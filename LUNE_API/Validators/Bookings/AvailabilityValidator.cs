using LUNE_API.Contracts.Bookings;
using FluentValidation;

namespace LUNE_API.Validators.Bookings;

public sealed class AvailabilityValidator : AbstractValidator<AvailabilityRequest>
{
    public AvailabilityValidator()
    {
        RuleFor(x => x.Date).NotEmpty();
        RuleFor(x => x.Guests).GreaterThan(0);
    }
}
