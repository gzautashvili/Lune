using Microsoft.EntityFrameworkCore;
using LUNE_API.Contracts.Allergens;
using LUNE_API.Contracts.Products;
using LUNE_API.Domain.Entities;
using LUNE_API.Domain.Results;
using LUNE_API.Persistence;

namespace LUNE_API.Services;

public sealed class ProductService(DataContext db)
{
    public async Task<Result<List<ProductResponse>>> GetAllAsync(ProductFilter req, CancellationToken ct)
    {
        var query = db.Products.AsQueryable();

        if (!string.IsNullOrWhiteSpace(req.Search))
            query = query.Where(p => p.Name.ToLower().Contains(req.Search.Trim().ToLower()));

        if (req.CategoryId is not null)
            query = query.Where(p => p.CategoryId == req.CategoryId);

        if (req.IsVegetarian is not null)
            query = query.Where(p => p.IsVegetarian == req.IsVegetarian);

        if (req.IsVegan is not null)
            query = query.Where(p => p.IsVegan == req.IsVegan);

        if (req.ExcludeAllergenIds is { Count: > 0 })
            query = query.Where(p => !p.Allergens.Any(a => req.ExcludeAllergenIds.Contains(a.Id)));

        return await query.OrderBy(p => p.Category.SortOrder)
            .ThenBy(p => p.Name).Select(p => new ProductResponse(
                p.Id,
                p.Name,
                p.Description,
                p.Price,
                p.ImageUrl,
                p.CategoryId,
                p.Category.Name,
                p.IsAvailable,
                p.IsVegetarian,
                p.IsVegan,
                p.Allergens.OrderBy(a => a.Name).Select(a => new AllergenResponse(a.Id, a.Name)).ToList()
            )).ToListAsync(ct);
    }

    public async Task<Result<ProductResponse>> GetByIdAsync(Guid id, CancellationToken ct)
    {
        var product = await db.Products.Where(p => p.Id == id)
            .Select(p => new ProductResponse(
                p.Id,
                p.Name,
                p.Description,
                p.Price,
                p.ImageUrl,
                p.CategoryId,
                p.Category.Name,
                p.IsAvailable,
                p.IsVegetarian,
                p.IsVegan,
                p.Allergens.OrderBy(a => a.Name).Select(a => new AllergenResponse(a.Id, a.Name)).ToList()
            )).FirstOrDefaultAsync(ct);

        if (product is null) return Error.NotFound("Product not found.");

        return product;
    }

    public async Task<Result<Guid>> CreateAsync(ProductRequest req, CancellationToken ct)
    {
        var name = req.Name.Trim();

        if (await db.Products.AnyAsync(p => p.Name.ToLower() == name.ToLower(), ct))
            return Error.Conflict("A product with this name already exists.");

        if (!await db.Categories.AnyAsync(c => c.Id == req.CategoryId, ct))
            return Error.Validation("Category not found.");

        var allergenIds = req.AllergenIds.Distinct().ToList();
        var allergens = await db.Allergens.Where(a => allergenIds.Contains(a.Id)).ToListAsync(ct);

        if (allergens.Count != allergenIds.Count)
            return Error.Validation("One or more allergens were not found.");

        var product = Product.Create(name, req.Description, req.Price, req.ImageUrl, req.CategoryId, req.IsVegetarian, req.IsVegan, allergens);

        db.Products.Add(product);
        await db.SaveChangesAsync(ct);

        return product.Id;
    }

    public async Task<Result> UpdateAsync(Guid id, ProductRequest req, CancellationToken ct)
    {
        var product = await db.Products.Include(p => p.Allergens).FirstOrDefaultAsync(p => p.Id == id, ct);

        if (product is null) return Error.NotFound("Product not found.");

        if (await db.Products.AnyAsync(p => p.Id != id && p.Name.ToLower() == req.Name.Trim().ToLower(), ct))
            return Error.Conflict("A product with this name already exists.");

        if (!await db.Categories.AnyAsync(c => c.Id == req.CategoryId, ct))
            return Error.Validation("Category not found.");

        var allergenIds = req.AllergenIds.Distinct().ToList();
        var allergens = await db.Allergens.Where(a => allergenIds.Contains(a.Id)).ToListAsync(ct);

        if (allergens.Count != allergenIds.Count)
            return Error.Validation("One or more allergens were not found.");

        product.Update(req.Name, req.Description, req.Price, req.ImageUrl, req.CategoryId, req.IsVegetarian, req.IsVegan, allergens);

        await db.SaveChangesAsync(ct);

        return Result.Success();
    }

    public async Task<Result> UpdateAvailabilityAsync(Guid id, UpdateAvailabilityRequest req, CancellationToken ct)
    {
        var product = await db.Products.FirstOrDefaultAsync(p => p.Id == id, ct);

        if (product is null) return Error.NotFound("Product not found.");

        product.SetAvailable(req.IsAvailable);
        await db.SaveChangesAsync(ct);

        return Result.Success();
    }

    public async Task<Result> DeleteAsync(Guid id, CancellationToken ct)
    {
        var product = await db.Products.FirstOrDefaultAsync(p => p.Id == id, ct);

        if (product is null) return Error.NotFound("Product not found.");

        db.Products.Remove(product);
        await db.SaveChangesAsync(ct);

        return Result.Success();
    }
}