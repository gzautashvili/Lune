namespace LUNE_API.Contracts.Products;

public sealed record ProductRequest(
    string Name,
    string Description,
    decimal Price,
    string ImageUrl,
    Guid CategoryId,
    bool IsVegetarian,
    bool IsVegan,
    List<Guid> AllergenIds
);
