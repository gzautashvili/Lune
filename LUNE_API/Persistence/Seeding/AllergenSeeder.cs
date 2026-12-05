using Microsoft.EntityFrameworkCore;
using LUNE_API.Domain.Entities;

namespace LUNE_API.Persistence.Seeding;

public static class AllergenSeeder
{
    public static async Task SeedAsync(DataContext context, CancellationToken cancellationToken)
    {
        if (await context.Allergens.AnyAsync(cancellationToken)) return;

        context.Allergens.AddRange(
            Allergen.Create(Guid.Parse("8f76addf-314b-4d60-9960-2bc2b8056cc0"), "Gluten"),
            Allergen.Create(Guid.Parse("7915a82c-3259-4d55-9000-4fdeaedb6b7a"), "Dairy"),
            Allergen.Create(Guid.Parse("cf42e7b2-3174-47cd-95ce-16232d7b6d99"), "Eggs"),
            Allergen.Create(Guid.Parse("03e1a521-e6c7-48f0-bc67-09ac8fbaadfe"), "Nuts"),
            Allergen.Create(Guid.Parse("a18d9a4d-463f-42ee-824b-de36e33d6d3d"), "Fish"),
            Allergen.Create(Guid.Parse("06129415-1dc2-4787-9b68-6765c96f971e"), "Shellfish"),
            Allergen.Create(Guid.Parse("3c0b7f0e-6a51-4c2e-9d0a-5b8f1e2d7a41"), "Molluscs"),
            Allergen.Create(Guid.Parse("b6e2d9a4-1f3c-4e8b-a7d5-9c4f2e1b8a63"), "Celery"),
            Allergen.Create(Guid.Parse("5d8a1c3e-7b2f-4a9d-8e6c-1f4b7a2d9c85"), "Mustard"),
            Allergen.Create(Guid.Parse("e4f7b2a9-3d6c-4b1e-9a8f-2c5d8e1a7b96"), "Sulphites")
        );

        await context.SaveChangesAsync(cancellationToken);
    }
}
