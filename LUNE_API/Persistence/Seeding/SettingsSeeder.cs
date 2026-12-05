using Microsoft.EntityFrameworkCore;
using LUNE_API.Domain.Entities;

namespace LUNE_API.Persistence.Seeding;

public static class SettingsSeeder
{
    public static async Task SeedAsync(DataContext context, CancellationToken cancellationToken)
    {
        if (await context.Settings.AnyAsync(cancellationToken)) return;

        context.Settings.Add(Settings.Create("Lune", "14 Kote Afkhazi Street, Tbilisi 0105, Georgia", "+995322001122", "info@lune.ge"));

        await context.SaveChangesAsync(cancellationToken);
    }
}
