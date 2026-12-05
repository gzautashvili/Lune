using LUNE_API.Domain.Results;

namespace LUNE_API.Domain.Entities;

public sealed class Table : Entity
{
    public const int MaxEmptySeats = 2;

    public int Number { get; private set; }
    public int Seats { get; private set; }
    public bool IsActive { get; private set; } = true;

    public int PositionX { get; private set; }
    public int PositionY { get; private set; }

    // Relationship with bookings (one to many)
    private readonly List<Booking> _bookings = [];
    public IReadOnlyCollection<Booking> Bookings => _bookings;

    private Table() { }

    public static Table Create(int number, int seats, int positionX, int positionY) => new()
    {
        Number = number,
        Seats = seats,
        PositionX = positionX,
        PositionY = positionY
    };

    public void Update(int number, int seats, int positionX, int positionY)
    {
        Number = number;
        Seats = seats;
        PositionX = positionX;
        PositionY = positionY;
    }

    public void SetActive(bool isActive) => IsActive = isActive;

    public Result CanSeat(int guests)
    {
        if (!IsActive) return Error.Conflict($"Table {Number} is not in use.");

        if (Seats < guests) return Error.Conflict($"Table {Number} has only {Seats} seats.");

        return Result.Success();
    }

    public Result CanBook(int guests)
    {
        var check = CanSeat(guests);

        if (!check.IsSuccess) return check;

        if (Seats > guests + MaxEmptySeats)
            return Error.Conflict($"Table {Number} has {Seats} seats, too many for {guests} guests. Please choose a smaller table.");

        return Result.Success();
    }
}