namespace LUNE_API.Domain.Entities;

public sealed class Category : Entity
{
    public string Name { get; private set; } = string.Empty;
    public int SortOrder { get; private set; }

    // Relationship with products (one to many)
    private readonly List<Product> _products = [];
    public IReadOnlyCollection<Product> Products => _products;

    private Category() { }

    public static Category Create(string name, int sortOrder)
        => new Category { Name = name.Trim(), SortOrder = sortOrder };

    public void Update(string name, int sortOrder)
    {
        Name = name.Trim();
        SortOrder = sortOrder;
    }
}