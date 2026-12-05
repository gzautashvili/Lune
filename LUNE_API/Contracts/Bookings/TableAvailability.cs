namespace LUNE_API.Contracts.Bookings;

public sealed record TableAvailability(Guid TableId, int Number, int Seats, int PositionX, int PositionY, TableAvailabilityStatus Status);
