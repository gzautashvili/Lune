namespace LUNE_API.Domain.Entities;

public sealed class Product : Entity
{
    public string Name { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public string ImageUrl { get; private set; } = string.Empty;
    public decimal Price { get; private set; }

    public bool IsAvailable { get; private set; } = true;
    public bool IsVegetarian { get; private set; }
    public bool IsVegan { get; private set; }

    // Relationship with category (one to many)
    public Guid CategoryId { get; private set; }
    public Category Category { get; private set; } = null!;

    // Relationship with allergens (many to many)
    private readonly List<Allergen> _allergens = [];
    public IReadOnlyCollection<Allergen> Allergens => _allergens;

    private Product() { }

    public static Product Create(string name, string description, decimal price, string imageUrl, Guid categoryId, bool isVegetarian, bool isVegan, IEnumerable<Allergen> allergens)
    {
        var product = new Product
        {
            Price = price,
            IsVegan = isVegan,
            Name = name.Trim(),
            CategoryId = categoryId,
            ImageUrl = imageUrl.Trim(),
            IsVegetarian = isVegetarian,
            Description = description.Trim(),
        };

        product._allergens.AddRange(allergens);

        return product;
    }

    public void Update(string name, string description, decimal price, string imageUrl, Guid categoryId, bool isVegetarian, bool isVegan, IEnumerable<Allergen> allergens)
    {
        Name = name.Trim();
        ImageUrl = imageUrl.Trim();
        Description = description.Trim();

        Price = price;
        IsVegan = isVegan;
        CategoryId = categoryId;
        IsVegetarian = isVegetarian;

        _allergens.Clear();
        _allergens.AddRange(allergens);
    }

    public void SetAvailable(bool isAvailable) => IsAvailable = isAvailable;
}