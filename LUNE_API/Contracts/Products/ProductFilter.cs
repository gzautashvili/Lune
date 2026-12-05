namespace LUNE_API.Contracts.Products;

public sealed record ProductFilter(
    string? Search,
    Guid? CategoryId,
    bool? IsVegetarian,
    bool? IsVegan,
    List<Guid>? ExcludeAllergenIds
);
