using Microsoft.EntityFrameworkCore;

namespace LUNE_API.Persistence.Seeding;

// Registered in UseSeeding / UseAsyncSeeding, so it runs after Database.Migrate()
// or `dotnet ef database update`. Each seeder only inserts when its table is empty.
public static class DatabaseSeeder
{
    public static void Seed(DbContext context) => SeedAsync(context, CancellationToken.None).GetAwaiter().GetResult();

    public static async Task SeedAsync(DbContext context, CancellationToken cancellationToken)
    {
        var dataContext = (DataContext)context;

        await UserSeeder.SeedAsync(dataContext, cancellationToken);
        await SettingsSeeder.SeedAsync(dataContext, cancellationToken);
        await AllergenSeeder.SeedAsync(dataContext, cancellationToken);
        await CategorySeeder.SeedAsync(dataContext, cancellationToken);
        await TableSeeder.SeedAsync(dataContext, cancellationToken);
        await ProductSeeder.SeedAsync(dataContext, cancellationToken);
        await BookingSeeder.SeedAsync(dataContext, cancellationToken);
        await ReviewSeeder.SeedAsync(dataContext, cancellationToken);
    }
}