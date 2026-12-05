namespace LUNE_API.Contracts.Bookings;

public sealed record AvailabilitySlot(DateTimeOffset StartsAt, int FreeTables);
