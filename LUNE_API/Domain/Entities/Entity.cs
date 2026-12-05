namespace LUNE_API.Domain.Entities;

public abstract class Entity
{
    public Guid Id { get; protected init; }

    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset? UpdatedAt { get; private set; }
}