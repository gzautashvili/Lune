namespace LUNE_API.Contracts.Bookings;

public sealed record CreateWalkInRequest(string GuestName, string GuestPhone, int Guests, Guid TableId, string? Note);
