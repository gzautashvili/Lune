using LUNE_API.Contracts.Allergens;

namespace LUNE_API.Contracts.Products;

public sealed record ProductResponse(
    Guid Id,
    string Name,
    string Description,
    decimal Price,
    string ImageUrl,
    Guid CategoryId,
    string CategoryName,
    bool IsAvailable,
    bool IsVegetarian,
    bool IsVegan,
    List<AllergenResponse> Allergens
);
