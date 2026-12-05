using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LUNE_API.Contracts.Staff;
using LUNE_API.Extensions;
using LUNE_API.Services;
using FluentValidation;

namespace LUNE_API.Controllers;

[ApiController]
[Route("api/staff")]
[Authorize(Policy = AuthExtensions.ManagerPolicy)]
[Produces("application/json")]
public sealed class StaffController(StaffService staffService) : ControllerBase
{
    [HttpGet]
    [EndpointSummary("Get all staff accounts")]
    [EndpointDescription("Returns hosts and managers with name, email, phone and role.")]
    [ProducesResponseType<List<StaffResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult> GetAll(CancellationToken ct)
    {
        var result = await staffService.GetAllAsync(ct);

        return this.ToOk(result);
    }

    [HttpPost]
    [EndpointSummary("Create a host account")]
    [EndpointDescription("Creates a host with a first password and returns the new id. The host can change the password with POST /api/auth/change-password. 409 when the email is taken.")]
    [ProducesResponseType<Guid>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> CreateHost(CreateHostRequest req, IValidator<CreateHostRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await staffService.CreateHostAsync(req, ct);

        return this.ToCreated(result);
    }
}
