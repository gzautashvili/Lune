using LUNE_API.Domain.Results;

namespace LUNE_API.Domain.Entities;

public sealed class Settings : Entity
{
    public string Name { get; private set; } = string.Empty;
    public string Address { get; private set; } = string.Empty;
    public string Phone { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;

    public TimeOnly OpensAt { get; private set; } = new(12, 0);
    public TimeOnly ClosesAt { get; private set; } = new(23, 0);

    public int BookingDurationMinutes { get; private set; } = 120;
    public int BookingIntervalMinutes { get; private set; } = 30;
    public int MinMinutesAhead { get; private set; } = 60;
    public int MaxDaysAhead { get; private set; } = 30;
    public int MaxGuests { get; private set; } = 10;
    public int ChangeDeadlineHours { get; private set; } = 24;

    public TimeOnly LastStart => ClosesAt.AddMinutes(-BookingDurationMinutes);

    private Settings() { }

    public static Settings Create(string name, string address, string phone, string email)
    {
        var settings = new Settings { Name = name, Address = address, Phone = phone, Email = email };

        return settings;
    }

    public void Update(
        string name, string address, string phone, string email, TimeOnly opensAt, TimeOnly closesAt,
        int bookingDurationMinutes, int bookingIntervalMinutes, int minMinutesAhead, int maxDaysAhead, int maxGuests, int changeDeadlineHours
    )
    {
        Name = name;
        Phone = phone;
        Email = email;
        Address = address;

        OpensAt = opensAt;
        ClosesAt = closesAt;

        BookingDurationMinutes = bookingDurationMinutes;
        BookingIntervalMinutes = bookingIntervalMinutes;
        ChangeDeadlineHours = changeDeadlineHours;
        MinMinutesAhead = minMinutesAhead;
        MaxDaysAhead = maxDaysAhead;
        MaxGuests = maxGuests;
    }

    public DateTimeOffset GetEndsAt(DateTimeOffset startsAt) => startsAt.AddMinutes(BookingDurationMinutes);

    public bool IsOpenAt(DateTimeOffset time)
    {
        var timeOfDay = TimeOnly.FromDateTime(time.UtcDateTime);

        return timeOfDay >= OpensAt && timeOfDay < ClosesAt;
    }

    public List<DateTimeOffset> GetStartTimes(DateOnly date)
    {
        var times = new List<DateTimeOffset>();

        for (var time = OpensAt; time <= LastStart; time = time.AddMinutes(BookingIntervalMinutes))
            times.Add(new DateTimeOffset(date.ToDateTime(time), TimeSpan.Zero));

        return times;
    }

    public Result CheckGuests(int guests) => ToResult(GuestsError(guests));

    public Result CheckDay(DateOnly date, int guests, DateTimeOffset now) => ToResult(GuestsError(guests) ?? DateError(date, now));

    public Result CheckBooking(DateTimeOffset startsAt, int guests, DateTimeOffset now) => ToResult(GuestsError(guests) ?? StartTimeError(startsAt, now));

    private Error? GuestsError(int guests)
    {
        if (guests < 1) return Error.Validation("A booking needs at least 1 guest.");

        return guests > MaxGuests ? Error.Validation($"We take bookings for up to {MaxGuests} guests. For larger groups, please call us at {Phone} about an event.") : null;
    }

    private Error? DateError(DateOnly date, DateTimeOffset now)
    {
        var today = DateOnly.FromDateTime(now.UtcDateTime);

        if (date < today) return Error.Validation("This date is in the past.");

        return date > today.AddDays(MaxDaysAhead) ? Error.Validation($"Bookings can be made up to {MaxDaysAhead} days ahead.") : null;
    }

    private Error? StartTimeError(DateTimeOffset startsAt, DateTimeOffset now)
    {
        var time = TimeOnly.FromDateTime(startsAt.UtcDateTime);

        if (time.Minute % BookingIntervalMinutes != 0 || time.Second != 0 || time.Millisecond != 0)
            return Error.Validation($"Bookings start every {BookingIntervalMinutes} minutes, for example 19:00 or 19:30.");

        if (startsAt < now) return Error.Validation("This time is in the past.");

        if (startsAt < now.AddMinutes(MinMinutesAhead))
            return Error.Validation($"Bookings must be made at least {MinMinutesAhead} minutes in advance.");

        var error = DateError(DateOnly.FromDateTime(startsAt.UtcDateTime), now);

        if (error is not null) return error;

        if (time < OpensAt || time > LastStart)
            return Error.Validation($"Bookings can start between {OpensAt:HH:mm} and {LastStart:HH:mm}.");

        return null;
    }

    private static Result ToResult(Error? error) => error ?? Result.Success();
}