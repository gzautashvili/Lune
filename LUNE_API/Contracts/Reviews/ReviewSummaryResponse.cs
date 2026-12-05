namespace LUNE_API.Contracts.Reviews;

public sealed record ReviewSummaryResponse(double AverageRating, int Count, Dictionary<int, int> RatingCounts);
