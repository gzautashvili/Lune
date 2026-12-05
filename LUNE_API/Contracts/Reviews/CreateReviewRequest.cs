namespace LUNE_API.Contracts.Reviews;

public sealed record CreateReviewRequest(string BookingCode, int Rating, string Text);
