using LUNE_API.Domain.Enums;

namespace LUNE_API.Contracts.Auth;

public sealed record UserResponse(Guid Id, string FullName, string Email, string PhoneNumber, UserRole Role);
