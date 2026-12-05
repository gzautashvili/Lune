using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using LUNE_API.Infrastructure.Email;
using LUNE_API.Domain.Entities;
using System.Globalization;
using LUNE_API.Persistence;

namespace LUNE_API.Services;

public sealed class BookingEmailService(DataContext db, EmailSender sender, EmailTemplates templates, IOptions<EmailOptions> options)
{
    private readonly string _webUrl = options.Value.WebUrl.TrimEnd('/');

    public Task SendConfirmedAsync(Booking booking, CancellationToken ct)
        => SendAsync(booking, "BookingConfirmed", $"Your booking {booking.Code} is confirmed", null, ct);

    public Task SendChangedAsync(Booking booking, bool isStaff, CancellationToken ct)
        => SendAsync(booking, "BookingChanged", $"Your booking {booking.Code} has changed",
            isStaff ? "We have made a change to your booking. Here are the new details." : "Your booking is updated. Here are the new details.", ct);

    public Task SendCancelledAsync(Booking booking, bool isStaff, CancellationToken ct)
        => SendAsync(booking, "BookingCancelled", $"Your booking {booking.Code} is cancelled",
            isStaff ? "We are sorry, but we had to cancel your booking." : "Your booking is cancelled, as you asked. We hope to see you another time.", ct);

    public Task SendReviewInviteAsync(Booking booking, CancellationToken ct)
        => SendAsync(booking, "ReviewInvite", "How was your visit?", null, ct);

    private async Task SendAsync(Booking booking, string template, string subject, string? intro, CancellationToken ct)
    {
        if (booking.GuestEmail is null) return;

        var settings = await db.Settings.AsNoTracking().SingleAsync(ct);
        var tableNumber = await db.Tables.Where(t => t.Id == booking.TableId).Select(t => t.Number).SingleAsync(ct);

        var values = new Dictionary<string, string>
        {
            ["Subject"] = subject,
            ["Intro"] = intro ?? string.Empty,
            ["GuestName"] = booking.GuestName,
            ["Code"] = booking.Code,
            ["Date"] = booking.StartsAt.UtcDateTime.ToString("dddd, d MMMM yyyy", CultureInfo.InvariantCulture),
            ["Time"] = $"{booking.StartsAt.UtcDateTime:HH:mm} – {booking.EndsAt.UtcDateTime:HH:mm} UTC",
            ["Guests"] = booking.Guests == 1 ? "1 guest" : $"{booking.Guests} guests",
            ["Table"] = $"Table {tableNumber}",
            ["BookingUrl"] = $"{_webUrl}/my-booking?code={booking.Code}",
            ["ReviewUrl"] = $"{_webUrl}/reviews?code={booking.Code}",
            ["BookUrl"] = $"{_webUrl}/book",
            ["ChangeDeadlineHours"] = settings.ChangeDeadlineHours.ToString(CultureInfo.InvariantCulture),
            ["ReviewWindowDays"] = Booking.ReviewWindowDays.ToString(CultureInfo.InvariantCulture),
            ["RestaurantName"] = settings.Name,
            ["RestaurantEmail"] = settings.Email,
            ["Address"] = settings.Address,
            ["Phone"] = settings.Phone
        };

        await sender.SendAsync(booking.GuestEmail, subject, templates.Render(template, values), ct);
    }
}
