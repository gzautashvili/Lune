namespace LUNE_API.Contracts.Bookings;

public sealed record UpdateBookingRequest(DateTimeOffset StartsAt, int Guests, Guid TableId);
