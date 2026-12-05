using System.Security.Cryptography;
using LUNE_API.Domain.Results;
using LUNE_API.Domain.Enums;

namespace LUNE_API.Domain.Entities;

public sealed class Booking : Entity
{
    public const int ReviewWindowDays = 30;

    private const string CodeAlphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    private const string CodePrefix = "LN-";
    private const int CodeLength = 4;

    public string Code { get; private set; } = string.Empty;

    public string GuestName { get; private set; } = string.Empty;
    public string GuestPhone { get; private set; } = string.Empty;
    public string? GuestEmail { get; private set; }
    public int Guests { get; private set; }

    public Occasion Occasion { get; private set; } = Occasion.None;
    public string? Note { get; private set; }

    public BookingSource Source { get; private set; }
    public BookingStatus Status { get; private set; } = BookingStatus.Confirmed;

    public DateTimeOffset StartsAt { get; private set; }
    public DateTimeOffset EndsAt { get; private set; }
    public DateTimeOffset? CancelledAt { get; private set; }

    // Relationship with table (one to many)
    public Guid TableId { get; private set; }
    public Table Table { get; private set; } = null!;

    // Relationship with review (one to one)
    public Review? Review { get; private set; }

    private Booking() { }

    public static Result<Booking> CreateOnline(
        string code, Table table, DateTimeOffset startsAt, int guests,
        string guestName, string guestPhone, string guestEmail, Occasion occasion, string? note,
        Settings settings, DateTimeOffset now)
    {
        var check = settings.CheckBooking(startsAt, guests, now);

        if (!check.IsSuccess) return check.Error!;

        check = table.CanBook(guests);

        if (!check.IsSuccess) return check.Error!;

        return new Booking
        {
            Code = code,
            TableId = table.Id,
            GuestName = guestName.Trim(),
            GuestPhone = guestPhone.Trim(),
            GuestEmail = guestEmail.Trim().ToLowerInvariant(),

            Guests = guests,
            Note = Clean(note),
            Occasion = occasion,

            Source = BookingSource.Online,
            Status = BookingStatus.Confirmed,

            StartsAt = startsAt,
            EndsAt = settings.GetEndsAt(startsAt)
        };
    }

    public static Result<Booking> CreateWalkIn(
        string code, Table table, int guests,
        string guestName, string guestPhone, string? note,
        Settings settings, DateTimeOffset now)
    {
        var check = settings.CheckGuests(guests);

        if (!check.IsSuccess) return check.Error!;

        if (!settings.IsOpenAt(now)) return Error.Conflict("The restaurant is closed now.");

        check = table.CanSeat(guests);

        if (!check.IsSuccess) return check.Error!;

        var startsAt = now.AddTicks(-(now.Ticks % TimeSpan.TicksPerMinute));

        return new Booking
        {
            Code = code,
            TableId = table.Id,
            GuestName = guestName.Trim(),

            GuestPhone = guestPhone.Trim(),
            Note = Clean(note),
            Guests = guests,

            Source = BookingSource.WalkIn,
            Status = BookingStatus.Seated,

            StartsAt = startsAt,
            EndsAt = settings.GetEndsAt(startsAt)
        };
    }

    public static string NewCode() => CodePrefix + RandomNumberGenerator.GetString(CodeAlphabet, CodeLength);

    public static string NormalizeCode(string code) => code.Trim().ToUpperInvariant();

    public Result Reschedule(Table table, DateTimeOffset startsAt, int guests, Settings settings, bool isStaff, DateTimeOffset now)
    {
        var check = CanChange(settings, isStaff, now);

        if (!check.IsSuccess) return check;

        check = settings.CheckBooking(startsAt, guests, now);

        if (!check.IsSuccess) return check;

        check = table.CanBook(guests);

        if (!check.IsSuccess) return check;

        TableId = table.Id;
        Guests = guests;
        StartsAt = startsAt;
        EndsAt = settings.GetEndsAt(startsAt);

        return Result.Success();
    }

    public Result Cancel(Settings settings, bool isStaff, DateTimeOffset now)
    {
        var check = CanChange(settings, isStaff, now);

        if (!check.IsSuccess) return check;

        Status = BookingStatus.Cancelled;
        CancelledAt = now;

        return Result.Success();
    }

    public Result Seat(DateTimeOffset now)
    {
        if (Status != BookingStatus.Confirmed)
            return Error.Conflict($"This booking is {Status}, only a confirmed booking can be seated.");

        if (DateOnly.FromDateTime(StartsAt.UtcDateTime) != DateOnly.FromDateTime(now.UtcDateTime))
            return Error.Conflict("Guests can be seated only on the day of their booking.");

        if (EndsAt <= now) return Error.Conflict("This booking is already over.");

        Status = BookingStatus.Seated;

        return Result.Success();
    }

    public Result Complete(DateTimeOffset now)
    {
        if (Status != BookingStatus.Seated)
            return Error.Conflict($"This booking is {Status}, only seated guests can be marked as completed.");

        Status = BookingStatus.Completed;

        if (now > StartsAt && now < EndsAt) EndsAt = now;

        return Result.Success();
    }

    public Result MarkNoShow(DateTimeOffset now)
    {
        if (Status != BookingStatus.Confirmed)
            return Error.Conflict($"This booking is {Status}, only a confirmed booking can be marked as no-show.");

        if (StartsAt > now) return Error.Conflict("A booking can be marked as no-show only after it has started.");

        Status = BookingStatus.NoShow;

        return Result.Success();
    }

    public Result CanBeReviewed(DateTimeOffset now)
    {
        if (Status != BookingStatus.Completed)
            return Error.Conflict("You can review a visit only after it is completed.");

        if (now > EndsAt.AddDays(ReviewWindowDays))
            return Error.Conflict($"Reviews can be written up to {ReviewWindowDays} days after the visit.");

        return Result.Success();
    }

    private Result CanChange(Settings settings, bool isStaff, DateTimeOffset now)
    {
        if (Status != BookingStatus.Confirmed)
            return Error.Conflict($"This booking is {Status} and can't be changed.");

        if (StartsAt <= now) return Error.Conflict("This booking has already started.");

        if (!isStaff && StartsAt < now.AddHours(settings.ChangeDeadlineHours))
            return Error.Conflict($"Bookings can be changed or cancelled up to {settings.ChangeDeadlineHours} hours before. Please call us at {settings.Phone}.");

        return Result.Success();
    }

    private static string? Clean(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}