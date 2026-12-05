using Microsoft.EntityFrameworkCore;
using LUNE_API.Contracts.Reviews;
using LUNE_API.Contracts.Common;
using LUNE_API.Domain.Entities;
using LUNE_API.Domain.Results;
using LUNE_API.Persistence;

namespace LUNE_API.Services;

public sealed class ReviewService(DataContext db)
{
    public async Task<Result<PagedResponse<ReviewResponse>>> GetAllAsync(ReviewFilter req, CancellationToken ct)
    {
        var query = db.Reviews.AsQueryable();

        if (req.Rating is not null) query = query.Where(r => r.Rating == req.Rating);

        var totalCount = await query.CountAsync(ct);

        var items = await query.OrderByDescending(r => r.CreatedAt)
            .Skip((req.Page - 1) * req.PageSize).Take(req.PageSize)
            .Select(r => new ReviewResponse(r.Id, r.Booking.GuestName, r.Booking.StartsAt, r.Rating, r.Text, r.CreatedAt))
            .ToListAsync(ct);

        return new PagedResponse<ReviewResponse>(items, req.Page, req.PageSize, totalCount);
    }

    public async Task<Result<ReviewSummaryResponse>> GetSummaryAsync(CancellationToken ct)
    {
        var counts = await db.Reviews
            .GroupBy(r => r.Rating)
            .Select(g => new { Rating = g.Key, Count = g.Count() })
            .ToDictionaryAsync(g => g.Rating, g => g.Count, ct);

        var total = counts.Values.Sum();
        var average = total == 0 ? 0 : Math.Round(counts.Sum(c => c.Key * c.Value) / (double)total, 1);

        return new ReviewSummaryResponse(average, total, Enumerable.Range(1, 5).ToDictionary(r => r, counts.GetValueOrDefault));
    }

    public async Task<Result<Guid>> CreateAsync(CreateReviewRequest req, CancellationToken ct)
    {
        var code = Booking.NormalizeCode(req.BookingCode);
        var booking = await db.Bookings.AsNoTracking().FirstOrDefaultAsync(b => b.Code == code, ct);

        if (booking is null) return Error.NotFound("Booking not found.");

        var check = booking.CanBeReviewed(DateTimeOffset.UtcNow);

        if (!check.IsSuccess) return check.Error!;

        if (await db.Reviews.AnyAsync(r => r.BookingId == booking.Id, ct))
            return Error.Conflict("This visit has already been reviewed.");

        var created = Review.Create(booking.Id, req.Rating, req.Text);

        if (!created.IsSuccess) return created.Error!;

        var review = created.Value!;

        db.Reviews.Add(review);
        await db.SaveChangesAsync(ct);

        return review.Id;
    }
}