using Microsoft.EntityFrameworkCore;
using LUNE_API.Domain.Entities;

namespace LUNE_API.Persistence.Seeding;

// Depends on BookingSeeder: reviews are attached to completed bookings by their code.
public static class ReviewSeeder
{
    public static async Task SeedAsync(DataContext context, CancellationToken cancellationToken)
    {
        if (await context.Reviews.AnyAsync(cancellationToken)) return;

        var codes = Reviews.Select(r => r.BookingCode).ToList();

        var bookings = await context.Bookings
            .Where(b => codes.Contains(b.Code))
            .ToDictionaryAsync(b => b.Code, b => new { b.Id, b.EndsAt }, cancellationToken);

        foreach (var item in Reviews)
        {
            var booking = bookings[item.BookingCode];
            var createdAt = booking.EndsAt.AddHours(1);

            var review = Review.Create(booking.Id, item.Rating, item.Text);
            var entry = context.Reviews.Add(review.Value ?? throw new InvalidOperationException(review.Error!.Message));

            entry.Property(r => r.CreatedAt).CurrentValue = createdAt;
            entry.Property(r => r.UpdatedAt).CurrentValue = createdAt;
        }

        await context.SaveChangesAsync(cancellationToken);
    }

    private sealed record ReviewSeed(string BookingCode, int Rating, string Text);

    private static readonly ReviewSeed[] Reviews =
    [
        new("LN-N4KD", 5,
            "A perfect weekday lunch. The French onion soup was rich and cheesy, and the service was quick and friendly. We will be back!"),

        new("LN-G7RA", 5,
            "We celebrated our anniversary here. The staff gave us a quiet table and brought a small dessert with a candle. The boeuf bourguignon was excellent."),

        new("LN-L3VE", 3,
            "The duck confit was very good, but the music was too loud and we could hardly talk."),

        new("LN-A6TB", 4,
            "Great place for a company dinner. The wine pairing was well chosen, but the steak frites came out a bit overcooked."),

        new("LN-G2ZM", 2,
            "We had a booking for 20:00 but waited almost 30 minutes for our table. The food was good, but the wait spoiled the evening.")
    ];
}
