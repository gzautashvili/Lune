using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LUNE_API.Contracts.Products;
using LUNE_API.Extensions;
using LUNE_API.Services;
using FluentValidation;

namespace LUNE_API.Controllers;

[ApiController]
[Route("api/products")]
[Produces("application/json")]
public sealed class ProductsController(ProductService productService) : ControllerBase
{
    [HttpGet]
    [EndpointSummary("Get the menu (dishes), with optional filters")]
    [EndpointDescription("Returns dishes ordered by category and name, including sold-out ones (isAvailable: false). Filters are optional and can be combined: name search, category, vegetarian, vegan, and hide dishes with given allergens.")]
    [ProducesResponseType<List<ProductResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult> GetAll([FromQuery] ProductFilter req, CancellationToken ct)
    {
        var result = await productService.GetAllAsync(req, ct);

        return this.ToOk(result);
    }

    [HttpGet("{id:guid}")]
    [EndpointSummary("Get one dish")]
    [EndpointDescription("Returns the dish with its category and allergens. 404 when it doesn't exist.")]
    [ProducesResponseType<ProductResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> GetById(Guid id, CancellationToken ct)
    {
        var result = await productService.GetByIdAsync(id, ct);

        return this.ToOk(result);
    }

    [HttpPost]
    [Authorize(Policy = AuthExtensions.ManagerPolicy)]
    [EndpointSummary("Add a dish to the menu")]
    [EndpointDescription("Returns the new id. A new dish is available. 400 when the category or an allergen doesn't exist, 409 when a dish with the same name exists.")]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<Guid>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Create(ProductRequest req, IValidator<ProductRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await productService.CreateAsync(req, ct);

        return this.ToCreated(result);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = AuthExtensions.ManagerPolicy)]
    [EndpointSummary("Change a dish")]
    [EndpointDescription("Replaces all fields, including the allergen list. Availability is changed with PATCH /api/products/{id}/availability. 400 when the category or an allergen doesn't exist, 404 when the dish doesn't exist, 409 when another dish has the same name.")]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Update(Guid id, ProductRequest req, IValidator<ProductRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await productService.UpdateAsync(id, req, ct);

        return this.ToNoContent(result);
    }

    [HttpPatch("{id:guid}/availability")]
    [Authorize(Policy = AuthExtensions.ManagerPolicy)]
    [EndpointSummary("Mark a dish as sold out or available again")]
    [EndpointDescription("A sold-out dish stays on the menu with isAvailable: false. 404 when the dish doesn't exist.")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> UpdateAvailability(Guid id, UpdateAvailabilityRequest req, CancellationToken ct)
    {
        var result = await productService.UpdateAvailabilityAsync(id, req, ct);

        return this.ToNoContent(result);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = AuthExtensions.ManagerPolicy)]
    [EndpointSummary("Delete a dish from the menu")]
    [EndpointDescription("Removes the dish for good. To hide it only for today, mark it as sold out instead. 404 when the dish doesn't exist.")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> Delete(Guid id, CancellationToken ct)
    {
        var result = await productService.DeleteAsync(id, ct);

        return this.ToNoContent(result);
    }
}
