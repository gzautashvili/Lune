namespace LUNE_API.Contracts.Restaurant;

public sealed record SettingsResponse(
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
    int ChangeDeadlineHours,
    int ReviewWindowDays
);
