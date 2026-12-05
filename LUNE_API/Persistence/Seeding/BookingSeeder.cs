using Microsoft.EntityFrameworkCore;
using LUNE_API.Domain.Entities;
using LUNE_API.Domain.Enums;
using LUNE_API.Domain.Results;

namespace LUNE_API.Persistence.Seeding;

public static class BookingSeeder
{
    public static async Task SeedAsync(DataContext context, CancellationToken cancellationToken)
    {
        if (await context.Bookings.AnyAsync(cancellationToken)) return;

        var settings = await context.Settings.AsNoTracking().SingleAsync(cancellationToken);
        var tables = await context.Tables.AsNoTracking().ToDictionaryAsync(t => t.Number, cancellationToken);
        var now = DateTimeOffset.UtcNow;
        var today = DateOnly.FromDateTime(now.UtcDateTime);

        foreach (var item in Bookings)
        {
            var table = tables[item.TableNumber];
            var startsAt = new DateTimeOffset(today.AddDays(item.DayOffset).ToDateTime(TimeOnly.Parse(item.Time)), TimeSpan.Zero);
            var bookedAt = startsAt.AddDays(-3) < now ? startsAt.AddDays(-3) : now;

            var booking = item.Source == BookingSource.WalkIn
                ? Check(Booking.CreateWalkIn(item.Code, table, item.Guests, item.GuestName, item.GuestPhone, item.Note, settings, startsAt))
                : Check(Booking.CreateOnline(item.Code, table, startsAt, item.Guests, item.GuestName, item.GuestPhone, item.GuestEmail!, item.Occasion, item.Note, settings, bookedAt));

            if (item.Status is BookingStatus.Completed && booking.Status is BookingStatus.Confirmed) Check(booking.Seat(startsAt));
            if (item.Status is BookingStatus.Completed) Check(booking.Complete(booking.EndsAt));
            if (item.Status is BookingStatus.NoShow) Check(booking.MarkNoShow(startsAt));
            if (item.Status is BookingStatus.Cancelled) Check(booking.Cancel(settings, isStaff: false, startsAt.AddDays(-2)));

            var createdAt = item.Source == BookingSource.WalkIn ? startsAt : bookedAt;
            var entry = context.Bookings.Add(booking);

            entry.Property(b => b.CreatedAt).CurrentValue = createdAt;
            entry.Property(b => b.UpdatedAt).CurrentValue = createdAt;
        }

        await context.SaveChangesAsync(cancellationToken);
    }

    private static T Check<T>(Result<T> result) => result.Value ?? throw new InvalidOperationException(result.Error!.Message);

    private static void Check(Result result)
    {
        if (!result.IsSuccess) throw new InvalidOperationException(result.Error!.Message);
    }

    private sealed record BookingSeed(
        string Code,
        int DayOffset,
        string Time,
        int Guests,
        int TableNumber,
        BookingSource Source,
        BookingStatus Status,
        string GuestName,
        string GuestPhone,
        string? GuestEmail = null,
        Occasion Occasion = Occasion.None,
        string? Note = null
    );

    private const string Nino = "Nino Beridze";
    private const string Giorgi = "Giorgi Kapanadze";
    private const string Mariam = "Mariam Lomidze";
    private const string Luka = "Luka Gelashvili";
    private const string Ana = "Ana Tsiklauri";

    private static readonly BookingSeed[] Bookings =
    [
        new("LN-N4KD", -6, "13:00", 2, 1, BookingSource.Online, BookingStatus.Completed, Nino, "+995555101010", "nino.beridze@example.com"),
        new("LN-G7RA", -5, "19:00", 2, 2, BookingSource.Online, BookingStatus.Completed, Giorgi, "+995555202020", "giorgi.kapanadze@example.com", Occasion.Anniversary, "A quiet table, please."),
        new("LN-W2LK", -5, "20:00", 4, 4, BookingSource.WalkIn, BookingStatus.Completed, "Levan Kiknadze", "+995599111222"),
        new("LN-M9XP", -4, "20:00", 6, 9, BookingSource.Online, BookingStatus.NoShow, Mariam, "+995555303030", "mariam.lomidze@example.com"),
        new("LN-L3VE", -3, "14:00", 3, 5, BookingSource.Online, BookingStatus.Completed, Luka, "+995555404040", "luka.gelashvili@example.com", Note: "We are coming with a small dog."),
        new("LN-A6TB", -2, "19:30", 8, 11, BookingSource.Online, BookingStatus.Completed, Ana, "+995555505050", "ana.tsiklauri@example.com", Occasion.Business, "Company dinner, we would like a wine pairing."),
        new("LN-P5HJ", -2, "13:30", 2, 3, BookingSource.Online, BookingStatus.Completed, "Irakli Tsereteli", "+995577333444", "irakli.tsereteli@example.com"),
        new("LN-N8QC", -1, "18:00", 2, 1, BookingSource.Online, BookingStatus.Cancelled, Nino, "+995555101010", "nino.beridze@example.com"),
        new("LN-G2ZM", -1, "20:00", 4, 6, BookingSource.Online, BookingStatus.Completed, Giorgi, "+995555202020", "giorgi.kapanadze@example.com"),

        new("LN-G5FW", 1, "13:00", 2, 1, BookingSource.Online, BookingStatus.Confirmed, Giorgi, "+995555202020", "giorgi.kapanadze@example.com"),
        new("LN-M3CY", 1, "19:00", 4, 4, BookingSource.Online, BookingStatus.Confirmed, Mariam, "+995555303030", "mariam.lomidze@example.com", Occasion.Birthday, "We will bring our own cake."),
        new("LN-L8RN", 1, "20:00", 4, 5, BookingSource.Online, BookingStatus.Confirmed, Luka, "+995555404040", "luka.gelashvili@example.com"),
        new("LN-P2EV", 1, "20:00", 4, 6, BookingSource.Online, BookingStatus.Confirmed, "Eka Mchedlishvili", "+995593555666", "eka.mchedlishvili@example.com", Note: "One guest is allergic to nuts."),
        new("LN-M6HS", 2, "19:30", 5, 9, BookingSource.Online, BookingStatus.Confirmed, Mariam, "+995555303030", "mariam.lomidze@example.com", Note: "We need a high chair for a toddler."),
        new("LN-L4TQ", 3, "20:00", 10, 12, BookingSource.Online, BookingStatus.Confirmed, Luka, "+995555404040", "luka.gelashvili@example.com", Occasion.Birthday, "Two guests are vegan."),
        new("LN-A9KX", 4, "18:00", 2, 2, BookingSource.Online, BookingStatus.Confirmed, Ana, "+995555505050", "ana.tsiklauri@example.com", Occasion.Anniversary, "It is a proposal! A quiet corner table if possible."),
        new("LN-N7JU", 5, "19:00", 4, 7, BookingSource.Online, BookingStatus.Confirmed, Nino, "+995555101010", "nino.beridze@example.com"),
        new("LN-P4ZG", 5, "13:00", 6, 10, BookingSource.Online, BookingStatus.Confirmed, "Zurab Gogoladze", "+995551777888", "zurab.gogoladze@example.com", Occasion.Business)
    ];
}
