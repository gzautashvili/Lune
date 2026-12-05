using Microsoft.EntityFrameworkCore;
using LUNE_API.Contracts.Restaurant;
using LUNE_API.Domain.Entities;
using LUNE_API.Domain.Results;
using LUNE_API.Persistence;

namespace LUNE_API.Services;

public sealed class SettingsService(DataContext db)
{
    public async Task<Result<SettingsResponse>> GetAsync(CancellationToken ct) => await db.Settings.Select(s => new SettingsResponse(
        s.Name,
        s.Address,
        s.Phone,
        s.Email,
        s.OpensAt,
        s.ClosesAt,
        s.BookingDurationMinutes,
        s.BookingIntervalMinutes,
        s.MinMinutesAhead,
        s.MaxDaysAhead,
        s.MaxGuests,
        s.ChangeDeadlineHours,
        Booking.ReviewWindowDays
    )).SingleAsync(ct);

    public async Task<Result> UpdateSettingsAsync(UpdateSettingsRequest req, CancellationToken ct)
    {
        var settings = await db.Settings.SingleAsync(ct);

        settings.Update(
            req.Name.Trim(), req.Address.Trim(), req.Phone.Trim(), req.Email.Trim().ToLowerInvariant(), req.OpensAt, req.ClosesAt,
            req.BookingDurationMinutes, req.BookingIntervalMinutes, req.MinMinutesAhead, req.MaxDaysAhead, req.MaxGuests, req.ChangeDeadlineHours
        );

        await db.SaveChangesAsync(ct);

        return Result.Success();
    }
}