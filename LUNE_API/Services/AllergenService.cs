using Microsoft.EntityFrameworkCore;
using LUNE_API.Contracts.Allergens;
using LUNE_API.Domain.Results;
using LUNE_API.Persistence;

namespace LUNE_API.Services;

public sealed class AllergenService(DataContext db)
{
    public async Task<Result<List<AllergenResponse>>> GetAllAsync(CancellationToken ct)
    {
        return await db.Allergens.OrderBy(a => a.Name)
            .Select(a => new AllergenResponse(a.Id, a.Name))
            .ToListAsync(ct);
    }
}
