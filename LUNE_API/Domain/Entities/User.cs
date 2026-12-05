using Isopoh.Cryptography.Argon2;
using LUNE_API.Domain.Enums;
using LUNE_API.Domain.Results;

namespace LUNE_API.Domain.Entities;

public sealed class User : Entity
{
    public string Email { get; private set; } = string.Empty;
    public string FullName { get; private set; } = string.Empty;
    public string PhoneNumber { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;

    public UserRole Role { get; private set; } = UserRole.Host;

    private User() { }

    public static User Create(string fullName, string email, string phoneNumber, string password, UserRole role) => new()
    {
        Role = role,
        Email = NormalizeEmail(email),
        FullName = fullName.Trim(),
        PhoneNumber = phoneNumber.Trim(),
        PasswordHash = Argon2.Hash(password)
    };

    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    public bool VerifyPassword(string password) => Argon2.Verify(PasswordHash, password);

    public Result ChangePassword(string currentPassword, string newPassword)
    {
        if (!VerifyPassword(currentPassword)) return Error.Validation("The current password is incorrect.");

        PasswordHash = Argon2.Hash(newPassword);

        return Result.Success();
    }
}