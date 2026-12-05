using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LUNE_API.Contracts.Tables;
using LUNE_API.Extensions;
using LUNE_API.Services;
using FluentValidation;

namespace LUNE_API.Controllers;

[ApiController]
[Route("api/tables")]
[Produces("application/json")]
public sealed class TablesController(TableService tableService) : ControllerBase
{
    [HttpGet]
    [Authorize(Policy = AuthExtensions.StaffPolicy)]
    [EndpointSummary("Get all tables")]
    [EndpointDescription("Returns all tables ordered by number with their floor plan position, including closed ones (isActive: false). Hosts use it to pick a table for a walk-in.")]
    [ProducesResponseType<List<TableResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult> GetAll(CancellationToken ct)
    {
        var result = await tableService.GetAllAsync(ct);

        return this.ToOk(result);
    }

    [HttpPost]
    [Authorize(Policy = AuthExtensions.ManagerPolicy)]
    [EndpointSummary("Add a table")]
    [EndpointDescription("PositionX and PositionY (0-20) are the table's cell on the floor plan grid. Returns the new id. 409 when a table with the same number exists.")]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<Guid>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Create(TableRequest req, IValidator<TableRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await tableService.CreateAsync(req, ct);

        return this.ToCreated(result);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = AuthExtensions.ManagerPolicy)]
    [EndpointSummary("Change a table's number, seats or floor plan position")]
    [EndpointDescription("404 when the table doesn't exist. 409 when the number is taken, or when fewer seats would not fit an upcoming booking or the guests seated there now.")]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Update(Guid id, TableRequest req, IValidator<TableRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await tableService.UpdateAsync(id, req, ct);

        return this.ToNoContent(result);
    }

    [HttpPatch("{id:guid}/active")]
    [Authorize(Policy = AuthExtensions.ManagerPolicy)]
    [EndpointSummary("Open or close a table for bookings")]
    [EndpointDescription("A closed table gets no new bookings (for example during repairs). 404 when the table doesn't exist, 409 when closing a table that has upcoming bookings.")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> UpdateStatus(Guid id, UpdateTableStatusRequest req, CancellationToken ct)
    {
        var result = await tableService.UpdateStatusAsync(id, req, ct);

        return this.ToNoContent(result);
    }
}
