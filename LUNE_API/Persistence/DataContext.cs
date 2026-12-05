using LUNE_API.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace LUNE_API.Persistence;

public sealed class DataContext(DbContextOptions<DataContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();

    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Allergen> Allergens => Set<Allergen>();
    public DbSet<Product> Products => Set<Product>();

    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<Table> Tables => Set<Table>();

    public DbSet<Settings> Settings => Set<Settings>();

    public DbSet<Review> Reviews => Set<Review>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<Enum>().HaveConversion<string>().HaveMaxLength(50);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(DataContext).Assembly);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        var now = DateTimeOffset.UtcNow;

        foreach (var entry in ChangeTracker.Entries<Entity>())
        {
            if (entry.State is EntityState.Modified)
                entry.Property(e => e.UpdatedAt).CurrentValue = now;

            if (entry.State is EntityState.Added && entry.Entity.CreatedAt == default)
                entry.Property(e => e.CreatedAt).CurrentValue = now;
        }

        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }
}