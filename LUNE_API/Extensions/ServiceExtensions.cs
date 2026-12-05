using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using LUNE_API.Persistence.Seeding;
using LUNE_API.Infrastructure.Email;
using LUNE_API.Persistence;
using LUNE_API.Services;
using FluentValidation;

namespace LUNE_API.Extensions;

public static class ServiceExtensions
{
    public static IServiceCollection AddServices(this IServiceCollection services, IConfiguration config)
    {
        services.AddDocumentation();
        services.AddProblemDetails();

        services.AddValidatorsFromAssemblyContaining<Program>();

        services.AddControllers().AddJsonOptions(options => ConfigureJson(options.JsonSerializerOptions));
        services.ConfigureHttpJsonOptions(options => ConfigureJson(options.SerializerOptions));

        services.AddDbContext<DataContext>(options => options
            .UseNpgsql(config.GetConnectionString("Default"))
            .UseSeeding((context, _) => DatabaseSeeder.Seed(context))
            .UseAsyncSeeding((context, _, cancellationToken) => DatabaseSeeder.SeedAsync(context, cancellationToken)));

        services.AddAuth(config);
        services.AddRateLimits();

        services.Configure<EmailOptions>(config.GetSection(EmailOptions.SectionName));
        services.AddScoped<EmailSender>();
        services.AddSingleton<EmailTemplates>();

        services.AddScoped<AuthService>();
        services.AddScoped<ProductService>();
        services.AddScoped<CategoryService>();
        services.AddScoped<AllergenService>();
        services.AddScoped<SettingsService>();
        services.AddScoped<BookingEmailService>();
        services.AddScoped<BookingService>();
        services.AddScoped<TableService>();
        services.AddScoped<ReviewService>();
        services.AddScoped<StaffService>();

        return services;
    }

    private static void ConfigureJson(JsonSerializerOptions options)
    {
        options.Converters.Add(new JsonStringEnumConverter());
        options.NumberHandling = JsonNumberHandling.Strict;
    }
}