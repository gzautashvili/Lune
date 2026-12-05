using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LUNE_API.Contracts.Restaurant;
using LUNE_API.Extensions;
using LUNE_API.Services;
using FluentValidation;

namespace LUNE_API.Controllers;

[ApiController]
[Route("api/restaurant")]
[Produces("application/json")]
public sealed class SettingsController(SettingsService settingsService) : ControllerBase
{
    [HttpGet]
    [EndpointSummary("Get restaurant info and booking rules")]
    [EndpointDescription("Returns the name, address, phone and email, the opening hours (the same every day, in UTC), and the booking rules: how long a booking lasts, the time step, how far ahead guests can book, the largest party and the change deadline.")]
    [ProducesResponseType<SettingsResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult> Get(CancellationToken ct)
    {
        var result = await settingsService.GetAsync(ct);

        return this.ToOk(result);
    }

    [HttpPut("/api/manager/settings")]
    [Authorize(Policy = AuthExtensions.ManagerPolicy)]
    [EndpointSummary("Change restaurant info and booking rules")]
    [EndpointDescription("Replaces all settings at once, including the opening hours. New rules apply only to new bookings and changes; existing bookings keep their times. BookingIntervalMinutes is 15, 30 or 60, and BookingDurationMinutes (60-240) must be a multiple of it, and OpensAt must fall on it (for example 12:00 or 12:30). ClosesAt must be after OpensAt with room for at least one booking; the last booking starts at ClosesAt minus the duration.")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> UpdateSettings(UpdateSettingsRequest req, IValidator<UpdateSettingsRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await settingsService.UpdateSettingsAsync(req, ct);

        return this.ToNoContent(result);
    }
}
