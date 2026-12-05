using Microsoft.EntityFrameworkCore;
using LUNE_API.Contracts.Tables;
using LUNE_API.Domain.Entities;
using LUNE_API.Domain.Results;
using LUNE_API.Domain.Enums;
using LUNE_API.Persistence;

namespace LUNE_API.Services;

public sealed class TableService(DataContext db)
{
    public async Task<Result<List<TableResponse>>> GetAllAsync(CancellationToken ct)
    {
        return await db.Tables.OrderBy(t => t.Number)
            .Select(t => new TableResponse(t.Id, t.Number, t.Seats, t.IsActive, t.PositionX, t.PositionY))
            .ToListAsync(ct);
    }

    public async Task<Result<Guid>> CreateAsync(TableRequest req, CancellationToken ct)
    {
        if (await db.Tables.AnyAsync(t => t.Number == req.Number, ct))
            return Error.Conflict($"Table {req.Number} already exists.");

        var table = Table.Create(req.Number, req.Seats, req.PositionX, req.PositionY);

        db.Tables.Add(table);
        await db.SaveChangesAsync(ct);

        return table.Id;
    }

    public async Task<Result> UpdateAsync(Guid id, TableRequest req, CancellationToken ct)
    {
        var table = await db.Tables.FirstOrDefaultAsync(t => t.Id == id, ct);

        if (table is null) return Error.NotFound("Table not found.");

        if (await db.Tables.AnyAsync(t => t.Id != id && t.Number == req.Number, ct))
            return Error.Conflict($"Table {req.Number} already exists.");

        var now = DateTimeOffset.UtcNow;

        if (await db.Bookings.AnyAsync(b => b.TableId == id && (b.Status == BookingStatus.Confirmed || b.Status == BookingStatus.Seated) && b.EndsAt > now && b.Guests > req.Seats, ct))
            return Error.Conflict($"Table {table.Number} has upcoming bookings for more than {req.Seats} guests.");

        table.Update(req.Number, req.Seats, req.PositionX, req.PositionY);

        await db.SaveChangesAsync(ct);

        return Result.Success();
    }

    public async Task<Result> UpdateStatusAsync(Guid id, UpdateTableStatusRequest req, CancellationToken ct)
    {
        var table = await db.Tables.FirstOrDefaultAsync(t => t.Id == id, ct);

        if (table is null) return Error.NotFound("Table not found.");

        var now = DateTimeOffset.UtcNow;

        if (!req.IsActive && await db.Bookings.AnyAsync(b => b.TableId == id && (b.Status == BookingStatus.Confirmed || b.Status == BookingStatus.Seated) && b.EndsAt > now, ct))
            return Error.Conflict($"Table {table.Number} has upcoming bookings. Cancel them before closing the table.");

        table.SetActive(req.IsActive);
        await db.SaveChangesAsync(ct);

        return Result.Success();
    }
}