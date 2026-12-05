namespace LUNE_API.Contracts.Reviews;

public sealed record ReviewFilter
{
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
    public int? Rating { get; init; }
}
