using Microsoft.EntityFrameworkCore;
using LUNE_API.Domain.Entities;

namespace LUNE_API.Persistence.Seeding;

public static class CategorySeeder
{
    public static async Task SeedAsync(DataContext context, CancellationToken cancellationToken)
    {
        if (await context.Categories.AnyAsync(cancellationToken)) return;

        context.Categories.AddRange(
            Category.Create("Starters", 1),
            Category.Create("Soups", 2),
            Category.Create("Mains", 3),
            Category.Create("Desserts", 4),
            Category.Create("Wine", 5)
        );

        await context.SaveChangesAsync(cancellationToken);
    }
}
