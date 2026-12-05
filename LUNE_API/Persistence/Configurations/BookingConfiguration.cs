using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using LUNE_API.Domain.Entities;

namespace LUNE_API.Persistence.Configurations;

public sealed class BookingConfiguration : IEntityTypeConfiguration<Booking>
{
    public void Configure(EntityTypeBuilder<Booking> builder)
    {
        builder.HasKey(b => b.Id);

        builder.Property(b => b.Code).HasMaxLength(7).IsRequired();
        builder.HasIndex(b => b.Code).IsUnique();

        builder.Property(b => b.GuestName).HasMaxLength(100).IsRequired();
        builder.Property(b => b.GuestPhone).HasMaxLength(20).IsRequired();
        builder.Property(b => b.GuestEmail).HasMaxLength(256);
        builder.Property(b => b.Note).HasMaxLength(500);

        builder.HasIndex(b => new { b.TableId, b.StartsAt });
        builder.HasIndex(b => b.StartsAt);

        builder.HasOne(b => b.Table)
            .WithMany(t => t.Bookings)
            .HasForeignKey(b => b.TableId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
