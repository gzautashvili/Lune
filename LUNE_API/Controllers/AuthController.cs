using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LUNE_API.Contracts.Auth;
using LUNE_API.Extensions;
using LUNE_API.Services;
using FluentValidation;

namespace LUNE_API.Controllers;

[ApiController]
[Route("api/auth")]
[Produces("application/json")]
public sealed class AuthController(AuthService authService) : ControllerBase
{
    [HttpPost("login")]
    [EnableRateLimiting(RateLimitExtensions.StrictPolicy)]
    [EndpointSummary("Log in and get an access token")]
    [EndpointDescription("Checks a staff email and password and returns a JWT access token with its expiry time. Send it as `Authorization: Bearer <token>`, or paste it into **Authorize**. Guests have no account. 401 when the email or password is wrong.")]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<AuthResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult> Login(LoginRequest req, IValidator<LoginRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await authService.LoginAsync(req, ct);

        return this.ToOk(result);
    }

    [Authorize]
    [HttpGet("me")]
    [EndpointSummary("Get my account")]
    [EndpointDescription("Returns the logged-in user's name, email, phone and role (Host or Manager). The frontend uses it to know who is logged in and what to show.")]
    [ProducesResponseType<UserResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> Me(CancellationToken ct)
    {
        var result = await authService.GetCurrentUserAsync(User.GetUserId(), ct);

        return this.ToOk(result);
    }

    [Authorize]
    [HttpPost("change-password")]
    [EnableRateLimiting(RateLimitExtensions.StrictPolicy)]
    [EndpointSummary("Change my password")]
    [EndpointDescription("Sets a new password after checking the current one. 400 when the current password is wrong or the new one is the same. The token you have stays valid.")]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> ChangePassword(ChangePasswordRequest req, IValidator<ChangePasswordRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await authService.ChangePasswordAsync(User.GetUserId(), req, ct);

        return this.ToNoContent(result);
    }
}