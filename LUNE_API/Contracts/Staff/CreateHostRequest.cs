namespace LUNE_API.Contracts.Staff;

public sealed record CreateHostRequest(string FullName, string Email, string PhoneNumber, string Password);
