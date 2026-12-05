using Microsoft.EntityFrameworkCore;
using LUNE_API.Domain.Entities;
using LUNE_API.Domain.Results;
using LUNE_API.Infrastructure.Auth;
using LUNE_API.Contracts.Auth;
using LUNE_API.Persistence;

namespace LUNE_API.Services;

public sealed class AuthService(DataContext db, TokenService tokenService)
{
    public async Task<Result<AuthResponse>> LoginAsync(LoginRequest req, CancellationToken ct)
    {
        var email = User.NormalizeEmail(req.Email);
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email == email, ct);

        if (user is null || !user.VerifyPassword(req.Password))
            return Error.Unauthorized("Invalid email or password.");

        var (token, expiresAt) = tokenService.CreateToken(user);

        return new AuthResponse(token, expiresAt);
    }

    public async Task<Result<UserResponse>> GetCurrentUserAsync(Guid userId, CancellationToken ct)
    {
        var user = await db.Users
            .Where(u => u.Id == userId)
            .Select(u => new UserResponse(u.Id, u.FullName, u.Email, u.PhoneNumber, u.Role))
            .FirstOrDefaultAsync(ct);

        if (user is null) return Error.NotFound("User not found.");

        return user;
    }

    public async Task<Result> ChangePasswordAsync(Guid userId, ChangePasswordRequest req, CancellationToken ct)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null) return Error.NotFound("User not found.");

        var result = user.ChangePassword(req.CurrentPassword, req.NewPassword);

        if (result.IsSuccess) await db.SaveChangesAsync(ct);

        return result;
    }
}