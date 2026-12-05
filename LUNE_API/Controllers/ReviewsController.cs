using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using LUNE_API.Contracts.Reviews;
using LUNE_API.Contracts.Common;
using LUNE_API.Extensions;
using LUNE_API.Services;
using FluentValidation;

namespace LUNE_API.Controllers;

[ApiController]
[Route("api/reviews")]
[Produces("application/json")]
public sealed class ReviewsController(ReviewService reviewService) : ControllerBase
{
    [HttpGet]
    [EndpointSummary("Get guest reviews, newest first")]
    [EndpointDescription("Paged list (page, pageSize up to 30), optionally only one rating. Shows the guest's name and visit date.")]
    [ProducesResponseType<PagedResponse<ReviewResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> GetAll([FromQuery] ReviewFilter req, IValidator<ReviewFilter> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await reviewService.GetAllAsync(req, ct);

        return this.ToOk(result);
    }

    [HttpGet("summary")]
    [EndpointSummary("Get the average rating and rating counts")]
    [EndpointDescription("Returns the average rating, the number of reviews, and how many reviews have each rating from 1 to 5.")]
    [ProducesResponseType<ReviewSummaryResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult> GetSummary(CancellationToken ct)
    {
        var result = await reviewService.GetSummaryAsync(ct);

        return this.ToOk(result);
    }

    [HttpPost]
    [EnableRateLimiting(RateLimitExtensions.StrictPolicy)]
    [EndpointSummary("Review a finished visit with the booking code")]
    [EndpointDescription("Only for a Completed booking, up to 30 days after the visit, one review per booking. Reviews can't be edited or deleted. 404 unknown code, 409 not completed, too late, or already reviewed.")]
    [ProducesResponseType<Guid>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Create(CreateReviewRequest req, IValidator<CreateReviewRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await reviewService.CreateAsync(req, ct);

        return this.ToCreated(result);
    }
}
