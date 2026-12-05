using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Mvc;
using LUNE_API.Contracts.Bookings;
using LUNE_API.Extensions;
using LUNE_API.Services;
using FluentValidation;

namespace LUNE_API.Controllers;

[ApiController]
[Route("api/bookings")]
[Produces("application/json")]
public sealed class BookingsController(BookingService bookingService) : ControllerBase
{
    [HttpGet("availability")]
    [Tags("Bookings: guests")]
    [EndpointSummary("Get free booking times for a day and party size")]
    [EndpointDescription("Returns the start times that still have a free table the party can book, with how many such tables are free. Step 1 of booking: pick a time, then the table with GET /api/bookings/tables. When changing a booking, send its id as exceptBookingId so the booking doesn't block its own table. 400 when the date is in the past or too far ahead, or the party is too large.")]
    [ProducesResponseType<List<AvailabilitySlot>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> GetAvailability([FromQuery] AvailabilityRequest req, IValidator<AvailabilityRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await bookingService.GetAvailabilityAsync(req, ct);

        return this.ToOk(result);
    }

    [HttpGet("tables")]
    [Tags("Bookings: guests")]
    [EndpointSummary("Get the floor plan with free tables for a time and party size")]
    [EndpointDescription("Returns every table with its number, seats, position on the floor plan (PositionX, PositionY: grid cells) and status: Closed (not in use), TooSmall (fewer seats than guests), TooBig (more than 2 empty seats), Booked (a booking overlaps the booking duration), Yours (the table of the booking sent as exceptBookingId, free for it) or Free. Step 2 of booking: the guest picks a Free table (or keeps Yours when changing) and books it. 400 when the time breaks a booking rule.")]
    [ProducesResponseType<List<TableAvailability>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> GetTables([FromQuery] TableAvailabilityRequest req, IValidator<TableAvailabilityRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await bookingService.GetTablesAsync(req, ct);

        return this.ToOk(result);
    }

    [HttpPost]
    [Tags("Bookings: guests")]
    [EnableRateLimiting(RateLimitExtensions.StrictPolicy)]
    [EndpointSummary("Book the chosen table and get a booking code")]
    [EndpointDescription("Books the table the guest picked (tableId from GET /api/bookings/tables) and returns { id, code }. The guest keeps the code (for example LN-4K7Q) to see, change, cancel and review the booking. Hosts use it too for guests who call.\n\n400 when a rule is broken: past time, not on the time step, outside opening hours, too far ahead or party too large. 404 unknown table. 409 when the table is not in use, too small, too big (more than 2 empty seats) or already taken at that time.")]
    [ProducesResponseType<BookingCreatedResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Create(CreateBookingRequest req, IValidator<CreateBookingRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await bookingService.CreateAsync(req, ct);

        return this.ToCreated(result);
    }

    [HttpGet("code/{code}")]
    [Tags("Bookings: guests")]
    [EnableRateLimiting(RateLimitExtensions.StrictPolicy)]
    [EndpointSummary("Get my booking with the booking code")]
    [EndpointDescription("Returns the booking: time, table, party size, status and guest details. 404 when no booking has this code.")]
    [ProducesResponseType<BookingResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> GetByCode(string code, CancellationToken ct)
    {
        var result = await bookingService.GetByCodeAsync(code, ct);

        return this.ToOk(result);
    }

    [HttpPut("code/{code}")]
    [Tags("Bookings: guests")]
    [EnableRateLimiting(RateLimitExtensions.StrictPolicy)]
    [EndpointSummary("Change my booking's time, party size or table with the booking code")]
    [EndpointDescription("Works for a confirmed booking until ChangeDeadlineHours (24 by default) before it starts. Send the time, party size and table (the same table to keep it). Every booking rule is checked again. 404 unknown code or table, 409 too late, not confirmed, or the table doesn't fit or is taken.")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> UpdateByCode(string code, UpdateBookingRequest req, IValidator<UpdateBookingRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await bookingService.UpdateByCodeAsync(code, req, ct);

        return this.ToNoContent(result);
    }

    [HttpPost("code/{code}/cancel")]
    [Tags("Bookings: guests")]
    [EnableRateLimiting(RateLimitExtensions.StrictPolicy)]
    [EndpointSummary("Cancel my booking with the booking code")]
    [EndpointDescription("Works for a confirmed booking until ChangeDeadlineHours (24 by default) before it starts. 404 unknown code, 409 too late or not confirmed.")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> CancelByCode(string code, CancellationToken ct)
    {
        var result = await bookingService.CancelByCodeAsync(code, ct);

        return this.ToNoContent(result);
    }

    [HttpGet]
    [Tags("Bookings: staff")]
    [Authorize(Policy = AuthExtensions.StaffPolicy)]
    [EndpointSummary("Get the day sheet: all bookings of one day")]
    [EndpointDescription("Returns every booking that starts on the day (UTC), all statuses, ordered by time and table, with occasions and notes. Without date it returns today.")]
    [ProducesResponseType<List<BookingResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult> GetForDate([FromQuery] DateOnly? date, CancellationToken ct)
    {
        var result = await bookingService.GetForDateAsync(date, ct);

        return this.ToOk(result);
    }

    [HttpGet("{id:guid}")]
    [Tags("Bookings: staff")]
    [Authorize(Policy = AuthExtensions.StaffPolicy)]
    [EndpointSummary("Get one booking by id")]
    [EndpointDescription("Returns the same data as the day sheet for one booking. 404 when it doesn't exist.")]
    [ProducesResponseType<BookingResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> GetById(Guid id, CancellationToken ct)
    {
        var result = await bookingService.GetByIdAsync(id, ct);

        return this.ToOk(result);
    }

    [HttpPut("{id:guid}")]
    [Tags("Bookings: staff")]
    [Authorize(Policy = AuthExtensions.StaffPolicy)]
    [EndpointSummary("Change a booking's time, party size or table")]
    [EndpointDescription("Like the guest change, but with no deadline: any time before the booking starts. Every rule is checked again. 404 booking or table not found, 409 not confirmed, already started, or the table doesn't fit or is taken.")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Update(Guid id, UpdateBookingRequest req, IValidator<UpdateBookingRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await bookingService.UpdateAsync(id, req, ct);

        return this.ToNoContent(result);
    }

    [HttpPost("{id:guid}/cancel")]
    [Tags("Bookings: staff")]
    [Authorize(Policy = AuthExtensions.StaffPolicy)]
    [EndpointSummary("Cancel a booking")]
    [EndpointDescription("Cancels a confirmed booking any time before it starts. 404 not found, 409 not confirmed or already started.")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Cancel(Guid id, CancellationToken ct)
    {
        var result = await bookingService.CancelAsync(id, ct);

        return this.ToNoContent(result);
    }

    [HttpPost("walk-in")]
    [Tags("Bookings: staff")]
    [Authorize(Policy = AuthExtensions.StaffPolicy)]
    [EndpointSummary("Seat guests who came without a booking")]
    [EndpointDescription("Creates a WalkIn booking at the table the host picks, starting now and already Seated, for the booking duration. 404 unknown table. 409 when the restaurant is closed now, or the table is closed, too small or taken.")]
    [ProducesResponseType<BookingCreatedResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> CreateWalkIn(CreateWalkInRequest req, IValidator<CreateWalkInRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await bookingService.CreateWalkInAsync(req, ct);

        return this.ToCreated(result);
    }

    [HttpPost("{id:guid}/seat")]
    [Tags("Bookings: staff")]
    [Authorize(Policy = AuthExtensions.StaffPolicy)]
    [EndpointSummary("Mark guests as arrived and seated")]
    [EndpointDescription("Confirmed → Seated. Only on the day of the booking and before it ends. 404 not found, 409 wrong status or wrong day.")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Seat(Guid id, CancellationToken ct)
    {
        var result = await bookingService.SeatAsync(id, ct);

        return this.ToNoContent(result);
    }

    [HttpPost("{id:guid}/complete")]
    [Tags("Bookings: staff")]
    [Authorize(Policy = AuthExtensions.StaffPolicy)]
    [EndpointSummary("Mark a visit as finished")]
    [EndpointDescription("Seated → Completed when the guests leave. If they leave early, the table is free from now. The guest can then review the visit with the booking code. 404 not found, 409 not seated.")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Complete(Guid id, CancellationToken ct)
    {
        var result = await bookingService.CompleteAsync(id, ct);

        return this.ToNoContent(result);
    }

    [HttpPost("{id:guid}/no-show")]
    [Tags("Bookings: staff")]
    [Authorize(Policy = AuthExtensions.StaffPolicy)]
    [EndpointSummary("Mark a booking as no-show")]
    [EndpointDescription("Confirmed → NoShow when the guests didn't come. Only after the booking time has started. 404 not found, 409 wrong status or too early.")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> MarkNoShow(Guid id, CancellationToken ct)
    {
        var result = await bookingService.MarkNoShowAsync(id, ct);

        return this.ToNoContent(result);
    }
}