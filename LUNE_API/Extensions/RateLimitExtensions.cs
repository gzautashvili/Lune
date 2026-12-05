using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using System.Globalization;

namespace LUNE_API.Extensions;

public static class RateLimitExtensions
{
    public const string StrictPolicy = "strict";

    public const int ReadLimit = 120;
    public const int WriteLimit = 30;
    public const int StrictLimit = 10;

    private static readonly TimeSpan Window = TimeSpan.FromMinutes(1);
    private const int SegmentsPerWindow = 6;

    public static IServiceCollection AddRateLimits(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context => IsRead(context.Request.Method)
                ? SlidingWindow($"read:{GetClientKey(context)}", ReadLimit)
                : SlidingWindow($"write:{GetClientKey(context)}", WriteLimit));

            options.AddPolicy(StrictPolicy, context => SlidingWindow($"strict:{GetClientKey(context)}", StrictLimit));

            options.OnRejected = OnRejectedAsync;
        });

        return services;
    }

    private static RateLimitPartition<string> SlidingWindow(string key, int permitLimit)
        => RateLimitPartition.GetSlidingWindowLimiter(key, _ => new SlidingWindowRateLimiterOptions
        {
            QueueLimit = 0,
            Window = Window,
            PermitLimit = permitLimit,
            SegmentsPerWindow = SegmentsPerWindow
        });

    private static bool IsRead(string method) => HttpMethods.IsGet(method) || HttpMethods.IsHead(method) || HttpMethods.IsOptions(method);

    private static string GetClientKey(HttpContext context)
    {
        var userId = context.User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;

        return userId is not null ? $"user:{userId}" : $"ip:{context.Connection.RemoteIpAddress}";
    }

    private static async ValueTask OnRejectedAsync(OnRejectedContext context, CancellationToken ct)
    {
        var seconds = (int)(Window / SegmentsPerWindow).TotalSeconds;
        var response = context.HttpContext.Response;

        response.StatusCode = StatusCodes.Status429TooManyRequests;
        response.Headers.RetryAfter = seconds.ToString(CultureInfo.InvariantCulture);

        var problemDetails = context.HttpContext.RequestServices.GetRequiredService<IProblemDetailsService>();

        await problemDetails.WriteAsync(new ProblemDetailsContext
        {
            HttpContext = context.HttpContext,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status429TooManyRequests,
                Title = "Too Many Requests",
                Detail = $"Too many requests. Please try again in {seconds} seconds."
            }
        });
    }
}