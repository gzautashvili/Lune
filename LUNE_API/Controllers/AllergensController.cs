using Microsoft.AspNetCore.Mvc;
using LUNE_API.Contracts.Allergens;
using LUNE_API.Extensions;
using LUNE_API.Services;

namespace LUNE_API.Controllers;

[ApiController]
[Route("api/allergens")]
[Produces("application/json")]
public sealed class AllergensController(AllergenService allergenService) : ControllerBase
{
    [HttpGet]
    [EndpointSummary("Get the allergen list")]
    [EndpointDescription("Returns the allergens used to label dishes, ordered by name. Use their ids in the menu filter excludeAllergenIds and in a dish's allergenIds.")]
    [ProducesResponseType<List<AllergenResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult> GetAll(CancellationToken ct)
    {
        var result = await allergenService.GetAllAsync(ct);

        return this.ToOk(result);
    }
}
