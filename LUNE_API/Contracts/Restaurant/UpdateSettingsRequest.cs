namespace LUNE_API.Contracts.Restaurant;

public sealed record UpdateSettingsRequest(
    string Name,
    string Address,
    string Phone,
    string Email,
    TimeOnly OpensAt,
    TimeOnly ClosesAt,
    int BookingDurationMinutes,
    int BookingIntervalMinutes,
    int MinMinutesAhead,
    int MaxDaysAhead,
    int MaxGuests,
    int ChangeDeadlineHours
);
