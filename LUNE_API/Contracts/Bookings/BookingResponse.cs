using LUNE_API.Domain.Enums;

namespace LUNE_API.Contracts.Bookings;

public sealed record BookingResponse(
    Guid Id,
    string Code,
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt,
    int Guests,
    Guid TableId,
    int TableNumber,
    BookingStatus Status,
    BookingSource Source,
    Occasion Occasion,
    string? Note,
    string GuestName,
    string GuestPhone,
    string? GuestEmail,
    DateTimeOffset? CancelledAt,
    DateTimeOffset CreatedAt
);
