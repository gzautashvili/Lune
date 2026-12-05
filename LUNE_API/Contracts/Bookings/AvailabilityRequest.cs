namespace LUNE_API.Contracts.Bookings;

public sealed record AvailabilityRequest(DateOnly Date, int Guests, Guid? ExceptBookingId);
