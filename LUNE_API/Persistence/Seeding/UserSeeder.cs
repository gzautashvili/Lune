using LUNE_API.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using LUNE_API.Domain.Entities;

namespace LUNE_API.Persistence.Seeding;

public static class UserSeeder
{
    public static async Task SeedAsync(DataContext context, CancellationToken cancellationToken)
    {
        if (await context.Users.AnyAsync(cancellationToken)) return;

        context.Users.AddRange(
            User.Create("Tamar Abashidze", "manager@lune.ge", "+995555700700", "Manager123!", UserRole.Manager),
            User.Create("Davit Chkheidze", "davit.host@lune.ge", "+995555710710", "Host123!", UserRole.Host),
            User.Create("Salome Japaridze", "salome.host@lune.ge", "+995555720720", "Host123!", UserRole.Host)
        );

        await context.SaveChangesAsync(cancellationToken);
    }
}
