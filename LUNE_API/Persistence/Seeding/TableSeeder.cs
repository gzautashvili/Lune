using Microsoft.EntityFrameworkCore;
using LUNE_API.Domain.Entities;

namespace LUNE_API.Persistence.Seeding;

public static class TableSeeder
{
    public static async Task SeedAsync(DataContext context, CancellationToken cancellationToken)
    {
        if (await context.Tables.AnyAsync(cancellationToken)) return;

        int[] seats = [2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 8, 10];

        context.Tables.AddRange(seats.Select((s, i) => Table.Create(i + 1, s, i % 4, i / 4)));

        await context.SaveChangesAsync(cancellationToken);
    }
}
