using LUNE_API.Contracts.Bookings;
using FluentValidation;

namespace LUNE_API.Validators.Bookings;

public sealed class TableAvailabilityValidator : AbstractValidator<TableAvailabilityRequest>
{
    public TableAvailabilityValidator()
    {
        RuleFor(x => x.StartsAt).NotEmpty();
        RuleFor(x => x.Guests).GreaterThan(0);
    }
}
