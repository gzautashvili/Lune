namespace LUNE_API.Contracts.Bookings;

public sealed record TableAvailabilityRequest(DateTimeOffset StartsAt, int Guests, Guid? ExceptBookingId);
