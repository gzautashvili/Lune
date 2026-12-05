using Microsoft.EntityFrameworkCore;
using LUNE_API.Domain.Entities;

namespace LUNE_API.Persistence.Seeding;

public static class TableSeeder
{
    public static async Task SeedAsync(DataContext context, CancellationToken cancellationToken)
    {
        if (await context.Tables.AnyAsync(cancellationToken)) return;

        (int Seats, int X, int Y)[] tables =
        [
            (2, 1, 1), (2, 5, 1), (2, 9, 1), (4, 13, 1),
            (4, 1, 5), (4, 5, 5), (4, 9, 5), (4, 13, 5),
            (6, 1, 9), (6, 6, 9), (8, 11, 9),
            (10, 1, 13)
        ];

        context.Tables.AddRange(tables.Select((t, i) => Table.Create(i + 1, t.Seats, t.X, t.Y)));

        await context.SaveChangesAsync(cancellationToken);
    }
}
