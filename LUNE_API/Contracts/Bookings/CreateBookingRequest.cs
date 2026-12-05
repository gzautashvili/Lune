using LUNE_API.Domain.Enums;

namespace LUNE_API.Contracts.Bookings;

public sealed record CreateBookingRequest(DateTimeOffset StartsAt, int Guests, Guid TableId, string GuestName, string GuestPhone, string GuestEmail, Occasion Occasion, string? Note);
