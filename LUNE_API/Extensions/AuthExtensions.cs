using LUNE_API.Infrastructure.Auth;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using LUNE_API.Domain.Enums;
using System.Security.Claims;
using System.Text;

namespace LUNE_API.Extensions;

public static class AuthExtensions
{
    public const string StaffPolicy = "staff";
    public const string ManagerPolicy = "manager";

    public static IServiceCollection AddAuth(this IServiceCollection services, IConfiguration config)
    {
        services.Configure<JwtOptions>(config.GetSection(JwtOptions.SectionName));

        var jwtOptions = config.GetSection(JwtOptions.SectionName).Get<JwtOptions>()!;

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.MapInboundClaims = false;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidIssuer = jwtOptions.Issuer,
                    ValidAudience = jwtOptions.Audience,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.Key)),
                    NameClaimType = JwtRegisteredClaimNames.Name,
                    RoleClaimType = "role"
                };
            });

        services.AddAuthorizationBuilder()
            .AddPolicy(StaffPolicy, policy => policy.RequireRole(nameof(UserRole.Host), nameof(UserRole.Manager)))
            .AddPolicy(ManagerPolicy, policy => policy.RequireRole(nameof(UserRole.Manager)));

        services.AddScoped<TokenService>();

        return services;
    }

    public static Guid GetUserId(this ClaimsPrincipal principal) => Guid.Parse(principal.FindFirst(JwtRegisteredClaimNames.Sub)!.Value);
}
