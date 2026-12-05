using Microsoft.EntityFrameworkCore;
using LUNE_API.Contracts.Categories;
using LUNE_API.Domain.Entities;
using LUNE_API.Domain.Results;
using LUNE_API.Persistence;

namespace LUNE_API.Services;

public sealed class CategoryService(DataContext db)
{
    public async Task<Result<List<CategoryResponse>>> GetAllAsync(CancellationToken ct)
    {
        return await db.Categories
            .OrderBy(c => c.SortOrder).ThenBy(c => c.Name)
            .Select(c => new CategoryResponse(c.Id, c.Name, c.SortOrder))
            .ToListAsync(ct);
    }

    public async Task<Result<Guid>> CreateAsync(CategoryRequest req, CancellationToken ct)
    {
        if (await db.Categories.AnyAsync(c => c.Name.ToLower() == req.Name.Trim().ToLower(), ct))
            return Error.Conflict("A category with this name already exists.");

        var category = Category.Create(req.Name, req.SortOrder);

        db.Categories.Add(category);
        await db.SaveChangesAsync(ct);

        return category.Id;
    }

    public async Task<Result> UpdateAsync(Guid id, CategoryRequest req, CancellationToken ct)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Id == id, ct);

        if (category is null) return Error.NotFound("Category not found.");

        if (await db.Categories.AnyAsync(c => c.Id != id && c.Name.ToLower() == req.Name.Trim().ToLower(), ct))
            return Error.Conflict("A category with this name already exists.");

        category.Update(req.Name, req.SortOrder);

        await db.SaveChangesAsync(ct);

        return Result.Success();
    }

    public async Task<Result> DeleteAsync(Guid id, CancellationToken ct)
    {
        var category = await db.Categories.FirstOrDefaultAsync(c => c.Id == id, ct);

        if (category is null) return Error.NotFound("Category not found.");

        if (await db.Products.AnyAsync(p => p.CategoryId == id, ct))
            return Error.Conflict("This category still has products. Move or delete them first.");

        db.Categories.Remove(category);
        await db.SaveChangesAsync(ct);

        return Result.Success();
    }
}