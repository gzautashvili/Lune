using Microsoft.EntityFrameworkCore;
using LUNE_API.Contracts.Staff;
using LUNE_API.Domain.Entities;
using LUNE_API.Domain.Enums;
using LUNE_API.Domain.Results;
using LUNE_API.Persistence;

namespace LUNE_API.Services;

public sealed class StaffService(DataContext db)
{
    public async Task<Result<List<StaffResponse>>> GetAllAsync(CancellationToken ct)
    {
        return await db.Users.OrderBy(u => u.Role).ThenBy(u => u.FullName)
            .Select(u => new StaffResponse(u.Id, u.FullName, u.Email, u.PhoneNumber, u.Role))
            .ToListAsync(ct);
    }

    public async Task<Result<Guid>> CreateHostAsync(CreateHostRequest req, CancellationToken ct)
    {
        var email = User.NormalizeEmail(req.Email);

        if (await db.Users.AnyAsync(u => u.Email == email, ct))
            return Error.Conflict("An account with this email already exists.");

        var user = User.Create(req.FullName, email, req.PhoneNumber, req.Password, UserRole.Host);

        db.Users.Add(user);
        await db.SaveChangesAsync(ct);

        return user.Id;
    }
}