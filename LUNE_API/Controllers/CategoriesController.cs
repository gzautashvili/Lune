using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LUNE_API.Contracts.Categories;
using LUNE_API.Extensions;
using LUNE_API.Services;
using FluentValidation;

namespace LUNE_API.Controllers;

[ApiController]
[Route("api/categories")]
[Produces("application/json")]
public sealed class CategoriesController(CategoryService categoryService) : ControllerBase
{
    [HttpGet]
    [EndpointSummary("Get the menu categories")]
    [EndpointDescription("Returns all categories in menu order (sortOrder, then name).")]
    [ProducesResponseType<List<CategoryResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult> GetAll(CancellationToken ct)
    {
        var result = await categoryService.GetAllAsync(ct);

        return this.ToOk(result);
    }

    [HttpPost]
    [Authorize(Policy = AuthExtensions.ManagerPolicy)]
    [EndpointSummary("Add a menu category")]
    [EndpointDescription("Returns the new id. 409 when a category with the same name exists (case-insensitive).")]
    [ProducesResponseType<Guid>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Create(CategoryRequest req, IValidator<CategoryRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await categoryService.CreateAsync(req, ct);

        return this.ToCreated(result);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = AuthExtensions.ManagerPolicy)]
    [EndpointSummary("Rename or reorder a menu category")]
    [EndpointDescription("Changes the name and sortOrder. 404 when the category doesn't exist, 409 when another category has the same name.")]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Update(Guid id, CategoryRequest req, IValidator<CategoryRequest> validator, CancellationToken ct)
    {
        var validation = await validator.ValidateAsync(req, ct);

        if (!validation.IsValid) return this.ToValidationProblem(validation);

        var result = await categoryService.UpdateAsync(id, req, ct);

        return this.ToNoContent(result);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = AuthExtensions.ManagerPolicy)]
    [EndpointSummary("Delete an empty menu category")]
    [EndpointDescription("404 when the category doesn't exist, 409 when it still has dishes: move or delete them first.")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult> Delete(Guid id, CancellationToken ct)
    {
        var result = await categoryService.DeleteAsync(id, ct);

        return this.ToNoContent(result);
    }
}
