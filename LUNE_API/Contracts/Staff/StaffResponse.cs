using LUNE_API.Domain.Enums;

namespace LUNE_API.Contracts.Staff;

public sealed record StaffResponse(Guid Id, string FullName, string Email, string PhoneNumber, UserRole Role);
