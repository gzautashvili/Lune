namespace LUNE_API.Domain.Entities;

public sealed class Allergen : Entity
{
    public string Name { get; private set; } = string.Empty;

    // Relationship with products (many to many)
    private readonly List<Product> _products = [];
    public IReadOnlyCollection<Product> Products => _products;

    private Allergen() { }

    public static Allergen Create(Guid id, string name) => new() { Id = id, Name = name.Trim() };
}