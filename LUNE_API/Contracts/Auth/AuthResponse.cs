namespace LUNE_API.Contracts.Auth;

public sealed record AuthResponse(string AccessToken, DateTimeOffset ExpiresAt);
