namespace LUNE_API.Contracts.Tables;

public sealed record TableResponse(Guid Id, int Number, int Seats, bool IsActive, int PositionX, int PositionY);
