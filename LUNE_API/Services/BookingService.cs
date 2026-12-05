using Microsoft.EntityFrameworkCore;
using LUNE_API.Contracts.Bookings;
using LUNE_API.Domain.Entities;
using System.Linq.Expressions;
using LUNE_API.Domain.Results;
using LUNE_API.Domain.Enums;
using System.Globalization;
using LUNE_API.Persistence;

namespace LUNE_API.Services;

public sealed class BookingService(DataContext db, BookingEmailService emails)
{
    public async Task<Result<List<AvailabilitySlot>>> GetAvailabilityAsync(AvailabilityRequest req, CancellationToken ct)
    {
        var settings = await GetSettingsAsync(ct);
        var now = DateTimeOffset.UtcNow;

        var check = settings.CheckDay(req.Date, req.Guests, now);

        if (!check.IsSuccess) return check.Error!;

        var startTimes = settings.GetStartTimes(req.Date)
            .Where(s => s >= now.AddMinutes(settings.MinMinutesAhead))
            .ToList();

        if (startTimes.Count == 0) return new List<AvailabilitySlot>();

        var maxSeats = req.Guests + Table.MaxEmptySeats;

        var tableIds = await db.Tables
            .Where(t => t.IsActive && t.Seats >= req.Guests && t.Seats <= maxSeats)
            .Select(t => t.Id)
            .ToListAsync(ct);

        var dayStart = startTimes[0];
        var dayEnd = settings.GetEndsAt(startTimes[^1]);

        var bookings = await db.Bookings
            .Where(b => tableIds.Contains(b.TableId) && b.Id != req.ExceptBookingId)
            .Where(b => b.Status == BookingStatus.Confirmed || b.Status == BookingStatus.Seated)
            .Where(b => b.StartsAt < dayEnd && b.EndsAt > dayStart)
            .Select(b => new { b.TableId, b.StartsAt, b.EndsAt })
            .ToListAsync(ct);

        var slots = new List<AvailabilitySlot>();

        foreach (var startsAt in startTimes)
        {
            var endsAt = settings.GetEndsAt(startsAt);

            var takenTables = bookings
                .Where(b => b.StartsAt < endsAt && b.EndsAt > startsAt)
                .Select(b => b.TableId).Distinct().Count();

            var freeTables = tableIds.Count - takenTables;

            if (freeTables > 0) slots.Add(new AvailabilitySlot(startsAt, freeTables));
        }

        return slots;
    }

    public async Task<Result<List<TableAvailability>>> GetTablesAsync(TableAvailabilityRequest req, CancellationToken ct)
    {
        var settings = await GetSettingsAsync(ct);

        var check = settings.CheckBooking(req.StartsAt, req.Guests, DateTimeOffset.UtcNow);

        if (!check.IsSuccess) return check.Error!;

        var endsAt = settings.GetEndsAt(req.StartsAt);
        var maxSeats = req.Guests + Table.MaxEmptySeats;

        var tables = await db.Tables
            .OrderBy(t => t.Number)
            .Select(t => new
            {
                t.Id,
                t.Number,
                t.Seats,
                t.PositionX,
                t.PositionY,
                t.IsActive,
                IsBooked = t.Bookings
                    .Where(b => b.Id != req.ExceptBookingId)
                    .Where(b => b.Status == BookingStatus.Confirmed || b.Status == BookingStatus.Seated)
                    .Any(b => b.StartsAt < endsAt && b.EndsAt > req.StartsAt),
                IsYours = t.Bookings.Any(b => b.Id == req.ExceptBookingId)
            })
            .ToListAsync(ct);

        return tables.Select(t => new TableAvailability(
            t.Id,
            t.Number,
            t.Seats,
            t.PositionX,
            t.PositionY,
            !t.IsActive ? TableAvailabilityStatus.Closed
            : t.Seats < req.Guests ? TableAvailabilityStatus.TooSmall
            : t.Seats > maxSeats ? TableAvailabilityStatus.TooBig
            : t.IsBooked ? TableAvailabilityStatus.Booked
            : t.IsYours ? TableAvailabilityStatus.Yours
            : TableAvailabilityStatus.Free
        )).ToList();
    }

    public async Task<Result<BookingCreatedResponse>> CreateAsync(CreateBookingRequest req, CancellationToken ct)
    {
        var settings = await GetSettingsAsync(ct);
        var table = await db.Tables.AsNoTracking().FirstOrDefaultAsync(t => t.Id == req.TableId, ct);

        if (table is null) return Error.NotFound("Table not found.");

        var created = Booking.CreateOnline(
            await GenerateCodeAsync(ct), table, req.StartsAt, req.Guests,
            req.GuestName, req.GuestPhone, req.GuestEmail, req.Occasion, req.Note,
            settings, DateTimeOffset.UtcNow
        );

        if (!created.IsSuccess) return created.Error!;

        var booking = created.Value!;
        var check = await CheckTableFreeAsync(booking, table, ct);

        if (!check.IsSuccess) return check.Error!;

        db.Bookings.Add(booking);
        await db.SaveChangesAsync(ct);
        await emails.SendConfirmedAsync(booking, ct);

        return new BookingCreatedResponse(booking.Id, booking.Code);
    }

    public async Task<Result<BookingCreatedResponse>> CreateWalkInAsync(CreateWalkInRequest req, CancellationToken ct)
    {
        var settings = await GetSettingsAsync(ct);
        var table = await db.Tables.AsNoTracking().FirstOrDefaultAsync(t => t.Id == req.TableId, ct);

        if (table is null) return Error.NotFound("Table not found.");

        var created = Booking.CreateWalkIn(
            await GenerateCodeAsync(ct), table, req.Guests,
            req.GuestName, req.GuestPhone, req.Note,
            settings, DateTimeOffset.UtcNow);

        if (!created.IsSuccess) return created.Error!;

        var booking = created.Value!;
        var check = await CheckTableFreeAsync(booking, table, ct);

        if (!check.IsSuccess) return check.Error!;

        db.Bookings.Add(booking);
        await db.SaveChangesAsync(ct);

        return new BookingCreatedResponse(booking.Id, booking.Code);
    }

    public async Task<Result<BookingResponse>> GetByCodeAsync(string code, CancellationToken ct)
    {
        var normalizedCode = Booking.NormalizeCode(code);

        var booking = await db.Bookings.Where(b => b.Code == normalizedCode).Select(ToResponse).FirstOrDefaultAsync(ct);

        if (booking is null) return Error.NotFound("Booking not found.");

        return booking;
    }

    public async Task<Result<BookingResponse>> GetByIdAsync(Guid id, CancellationToken ct)
    {
        var booking = await db.Bookings.Where(b => b.Id == id).Select(ToResponse).FirstOrDefaultAsync(ct);

        if (booking is null) return Error.NotFound("Booking not found.");

        return booking;
    }

    public async Task<Result> UpdateByCodeAsync(string code, UpdateBookingRequest req, CancellationToken ct)
    {
        var normalizedCode = Booking.NormalizeCode(code);
        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.Code == normalizedCode, ct);

        if (booking is null) return Error.NotFound("Booking not found.");

        return await ChangeAsync(booking, req, isStaff: false, ct);
    }

    public async Task<Result> UpdateAsync(Guid id, UpdateBookingRequest req, CancellationToken ct)
    {
        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.Id == id, ct);

        if (booking is null) return Error.NotFound("Booking not found.");

        return await ChangeAsync(booking, req, isStaff: true, ct);
    }

    public async Task<Result> CancelByCodeAsync(string code, CancellationToken ct)
    {
        var normalizedCode = Booking.NormalizeCode(code);
        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.Code == normalizedCode, ct);

        if (booking is null) return Error.NotFound("Booking not found.");

        return await CancelAsync(booking, isStaff: false, ct);
    }

    public async Task<Result> CancelAsync(Guid id, CancellationToken ct)
    {
        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.Id == id, ct);

        if (booking is null) return Error.NotFound("Booking not found.");

        return await CancelAsync(booking, isStaff: true, ct);
    }

    public async Task<Result<List<BookingResponse>>> GetForDateAsync(DateOnly? date, CancellationToken ct)
    {
        var day = date ?? DateOnly.FromDateTime(DateTimeOffset.UtcNow.UtcDateTime);

        var dayStart = new DateTimeOffset(day.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);
        var dayEnd = dayStart.AddDays(1);

        return await db.Bookings
            .Where(b => b.StartsAt >= dayStart && b.StartsAt < dayEnd)
            .OrderBy(b => b.StartsAt).ThenBy(b => b.Table.Number)
            .Select(ToResponse)
            .ToListAsync(ct);
    }

    public async Task<Result> SeatAsync(Guid id, CancellationToken ct)
    {
        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.Id == id, ct);

        if (booking is null) return Error.NotFound("Booking not found.");

        var result = booking.Seat(DateTimeOffset.UtcNow);

        if (result.IsSuccess) await db.SaveChangesAsync(ct);

        return result;
    }

    public async Task<Result> CompleteAsync(Guid id, CancellationToken ct)
    {
        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.Id == id, ct);

        if (booking is null) return Error.NotFound("Booking not found.");

        var result = booking.Complete(DateTimeOffset.UtcNow);

        if (!result.IsSuccess) return result;

        await db.SaveChangesAsync(ct);
        await emails.SendReviewInviteAsync(booking, ct);

        return result;
    }

    public async Task<Result> MarkNoShowAsync(Guid id, CancellationToken ct)
    {
        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.Id == id, ct);

        if (booking is null) return Error.NotFound("Booking not found.");

        var result = booking.MarkNoShow(DateTimeOffset.UtcNow);

        if (result.IsSuccess) await db.SaveChangesAsync(ct);

        return result;
    }

    private async Task<Result> ChangeAsync(Booking booking, UpdateBookingRequest req, bool isStaff, CancellationToken ct)
    {
        var settings = await GetSettingsAsync(ct);
        var table = await db.Tables.AsNoTracking().FirstOrDefaultAsync(t => t.Id == req.TableId, ct);

        if (table is null) return Error.NotFound("Table not found.");

        var result = booking.Reschedule(table, req.StartsAt, req.Guests, settings, isStaff, DateTimeOffset.UtcNow);

        if (!result.IsSuccess) return result;

        var check = await CheckTableFreeAsync(booking, table, ct);

        if (!check.IsSuccess) return check.Error!;

        await db.SaveChangesAsync(ct);
        await emails.SendChangedAsync(booking, isStaff, ct);

        return Result.Success();
    }

    private async Task<Result> CancelAsync(Booking booking, bool isStaff, CancellationToken ct)
    {
        var settings = await GetSettingsAsync(ct);
        var result = booking.Cancel(settings, isStaff, DateTimeOffset.UtcNow);

        if (!result.IsSuccess) return result;

        await db.SaveChangesAsync(ct);
        await emails.SendCancelledAsync(booking, isStaff, ct);

        return result;
    }

    private async Task<Settings> GetSettingsAsync(CancellationToken ct)
        => await db.Settings.AsNoTracking().SingleAsync(ct);

    private async Task<Result> CheckTableFreeAsync(Booking booking, Table table, CancellationToken ct)
    {
        var taken = await db.Bookings
            .Where(b => b.TableId == table.Id && b.Id != booking.Id)
            .Where(b => b.Status == BookingStatus.Confirmed || b.Status == BookingStatus.Seated)
            .Where(b => b.StartsAt < booking.EndsAt && b.EndsAt > booking.StartsAt)
            .OrderBy(b => b.StartsAt).Select(b => new { b.StartsAt, b.EndsAt })
            .FirstOrDefaultAsync(ct);

        if (taken is null) return Result.Success();

        return Error.Conflict(string.Create(CultureInfo.InvariantCulture, $"Table {table.Number} is taken from {taken.StartsAt:HH:mm} to {taken.EndsAt:HH:mm}. Please choose another table or time."));
    }

    private async Task<string> GenerateCodeAsync(CancellationToken ct)
    {
        while (true)
        {
            var code = Booking.NewCode();

            if (!await db.Bookings.AnyAsync(b => b.Code == code, ct)) return code;
        }
    }

    private static readonly Expression<Func<Booking, BookingResponse>> ToResponse = b => new BookingResponse(
        b.Id,
        b.Code,
        b.StartsAt,
        b.EndsAt,
        b.Guests,
        b.TableId,
        b.Table.Number,
        b.Status,
        b.Source,
        b.Occasion,
        b.Note,
        b.GuestName,
        b.GuestPhone,
        b.GuestEmail,
        b.CancelledAt,
        b.CreatedAt
    );
}