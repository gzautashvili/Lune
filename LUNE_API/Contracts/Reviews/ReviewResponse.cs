namespace LUNE_API.Contracts.Reviews;

public sealed record ReviewResponse(
    Guid Id,
    string GuestName,
    DateTimeOffset VisitedAt,
    int Rating,
    string Text,
    DateTimeOffset CreatedAt
);
