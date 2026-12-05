namespace LUNE_API.Contracts.Common;

public sealed record PagedResponse<T>(List<T> Items, int Page, int PageSize, int TotalCount);
