using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Swashbuckle.AspNetCore.SwaggerUI;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.OpenApi;

namespace LUNE_API.Extensions;

public static class DocumentationExtensions
{
    private const string DocumentUrl = "/openapi/v1.json";
    private const string BearerScheme = "Bearer";

    private const string Description = """
        API of **Lune**, a French bistro in Tbilisi: menu, table bookings and reviews.

        - **Guest**: no account; picks a time and a table on the floor plan, books it and gets a code (`LN-G5FW`) to see, change, cancel and review the booking.
        - **Host / Manager**: staff. Log in with `POST /api/auth/login`, then click **Authorize** and paste `accessToken`. Endpoints with a lock need it.
        - **Time**: everything is UTC, including the opening hours. Send times like `2026-12-05T20:00:00Z`.
        - **Errors**: every error is a `ProblemDetails`; `detail` says what went wrong, and a validation 400 also has `errors` (field → messages).
        """;

    private static readonly OpenApiTag[] Tags =
    [
        new() { Name = "Auth", Description = "Staff login, the current user and password change. Guests have no account." },
        new() { Name = "Settings", Description = "Restaurant contact details, opening hours and the booking policy. Public to read, manager to change." },
        new() { Name = "Categories", Description = "Menu sections (soups, mains, desserts...) in menu order." },
        new() { Name = "Products", Description = "Dishes on the menu. Public to read, manager to change." },
        new() { Name = "Allergens", Description = "Allergens used to label dishes and to filter the menu." },
        new() { Name = "Tables", Description = "Dining room tables. Staff can read them (hosts pick one for walk-ins); only the manager changes them. PositionX/PositionY place each table on the floor plan that guests pick from." },
        new() { Name = "Bookings: guests", Description = "What a guest does without an account: find a free time, pick a free table on the floor plan, book it, then see, change or cancel the booking with its code (`/code/{code}`)." },
        new() { Name = "Bookings: staff", Description = "What hosts and the manager do, by booking id: the day sheet, changes and cancellations, walk-ins, and the evening flow Confirmed → Seated → Completed, or Confirmed → NoShow." },
        new() { Name = "Reviews", Description = "Reviews of completed visits, written with the booking code. Public to read." },
        new() { Name = "Staff", Description = "Staff accounts. Manager only." }
    ];

    public static IServiceCollection AddDocumentation(this IServiceCollection services)
    {
        services.AddOpenApi(options =>
        {
            options.AddDocumentTransformer((document, _, _) =>
            {
                document.Info = new OpenApiInfo { Title = "Lune API", Version = "v1", Description = Description };
                document.Tags = new HashSet<OpenApiTag>(Tags);

                document.Components ??= new OpenApiComponents();
                document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
                document.Components.SecuritySchemes[BearerScheme] = new OpenApiSecurityScheme
                {
                    Scheme = "bearer",
                    BearerFormat = "JWT",
                    Type = SecuritySchemeType.Http,
                    Description = "Access token from POST /api/auth/login."
                };

                return Task.CompletedTask;
            });

            options.AddOperationTransformer(DocumentOperationAsync);
        });

        return services;
    }

    public static WebApplication UseDocumentation(this WebApplication app)
    {
        app.MapOpenApi();

        app.UseSwaggerUI(options =>
        {
            options.SwaggerEndpoint(DocumentUrl, "Lune API v1");
            options.DocumentTitle = "Lune API";
            options.EnablePersistAuthorization();
            options.DocExpansion(DocExpansion.None);
            options.DisplayRequestDuration();
            options.EnableFilter();
            options.EnableTryItOutByDefault();
            options.DefaultModelRendering(ModelRendering.Model);
            options.DefaultModelExpandDepth(0);
        });

        return app;
    }

    private static readonly Dictionary<int, string> ErrorDescriptions = new()
    {
        [StatusCodes.Status400BadRequest] = "Invalid input or a broken rule; detail (and errors) say what.",
        [StatusCodes.Status401Unauthorized] = "Wrong email or password.",
        [StatusCodes.Status404NotFound] = "Not found.",
        [StatusCodes.Status409Conflict] = "A rule blocks the request (see the endpoint description); detail says which."
    };

    private static async Task DocumentOperationAsync(OpenApiOperation operation, OpenApiOperationTransformerContext context, CancellationToken ct)
    {
        var metadata = context.Description.ActionDescriptor.EndpointMetadata;
        var authorize = metadata.OfType<IAuthorizeData>().ToList();
        var requiresToken = authorize.Count > 0 && !metadata.OfType<IAllowAnonymous>().Any();
        var method = context.Description.HttpMethod ?? "GET";
        var limit = metadata.OfType<EnableRateLimitingAttribute>().Any(a => a.PolicyName == RateLimitExtensions.StrictPolicy) ? $"{RateLimitExtensions.StrictLimit} (strict)"
            : HttpMethods.IsGet(method) ? $"{RateLimitExtensions.ReadLimit} (read)"
            : $"{RateLimitExtensions.WriteLimit} (write)";

        var (role, access) = !requiresToken ? ("Public", "Public, no token needed.")
            : authorize.Any(a => a.Policy == AuthExtensions.ManagerPolicy) ? ("Manager", "Manager only, token required.")
            : authorize.Any(a => a.Policy == AuthExtensions.StaffPolicy) ? ("Host, Manager", "Host or Manager, token required.")
            : ("Logged in", "Any logged-in staff member, token required.");

        operation.Summary = $"[{role}] {operation.Summary}";
        operation.Description = $"**Access:** {access}  \n**Rate limit:** {limit} requests per minute per user, or per IP without a token.\n\n{operation.Description}";

        operation.Responses ??= new OpenApiResponses();

        if (requiresToken)
        {
            operation.Security = [new OpenApiSecurityRequirement { [new OpenApiSecuritySchemeReference(BearerScheme, context.Document)] = [] }];

            AddResponse(operation, StatusCodes.Status401Unauthorized, "No access token, or the token is invalid or expired.");

            if (authorize.Any(a => a.Policy is not null))
                AddResponse(operation, StatusCodes.Status403Forbidden, "The user's role can't call this endpoint.");
        }

        AddResponse(operation, StatusCodes.Status429TooManyRequests, "Rate limit reached. The Retry-After header says how many seconds to wait.");
        AddResponse(operation, StatusCodes.Status500InternalServerError, "Unexpected server error.");

        var problem = await GetSchemaAsync<ProblemDetails>(context, ct);
        var validationProblem = await GetSchemaAsync<ValidationProblemDetails>(context, ct);
        var responses = new OpenApiResponses();

        foreach (var (key, response) in operation.Responses.OrderBy(r => r.Key))
        {
            var status = int.Parse(key);
            var description = ErrorDescriptions.GetValueOrDefault(status);

            if (status == StatusCodes.Status204NoContent)
            {
                responses[key] = new OpenApiResponse { Description = response.Description };
                continue;
            }

            responses[key] = status < 400 ? response : new OpenApiResponse
            {
                Description = description is not null && response.Description == ReasonPhrases.GetReasonPhrase(status) ? description : response.Description,
                Content = new Dictionary<string, OpenApiMediaType>
                {
                    ["application/problem+json"] = new() { Schema = status == StatusCodes.Status400BadRequest ? validationProblem : problem }
                }
            };
        }

        operation.Responses = responses;
    }

    private static async Task<IOpenApiSchema> GetSchemaAsync<T>(OpenApiOperationTransformerContext context, CancellationToken ct)
    {
        var name = typeof(T).Name;
        var schema = await context.GetOrCreateSchemaAsync(typeof(T), null, ct);

        context.Document!.AddComponent(name, schema);

        return new OpenApiSchemaReference(name, context.Document);
    }

    private static void AddResponse(OpenApiOperation operation, int statusCode, string description)
        => operation.Responses!.TryAdd(statusCode.ToString(), new OpenApiResponse { Description = description });
}