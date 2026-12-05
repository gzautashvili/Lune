using LUNE_API.Domain.Results;

namespace LUNE_API.Domain.Entities;

public sealed class Review : Entity
{
    public int Rating { get; private set; }
    public string Text { get; private set; } = string.Empty;

    // Relationship with booking (one to one)
    public Guid BookingId { get; private set; }
    public Booking Booking { get; private set; } = null!;

    private Review() { }

    public static Result<Review> Create(Guid bookingId, int rating, string text)
    {
        if (rating is < 1 or > 5) return Error.Validation("Rating must be from 1 to 5.");

        if (string.IsNullOrWhiteSpace(text) || text.Trim().Length is < 10 or > 2000)
            return Error.Validation("Review text must be from 10 to 2000 characters.");

        return new Review { BookingId = bookingId, Rating = rating, Text = text.Trim() };
    }
}