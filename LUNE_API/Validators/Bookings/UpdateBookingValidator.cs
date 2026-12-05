using LUNE_API.Contracts.Bookings;
using FluentValidation;

namespace LUNE_API.Validators.Bookings;

public sealed class UpdateBookingValidator : AbstractValidator<UpdateBookingRequest>
{
    public UpdateBookingValidator()
    {
        RuleFor(x => x.StartsAt).NotEmpty();
        RuleFor(x => x.Guests).GreaterThan(0);
        RuleFor(x => x.TableId).NotEmpty();
    }
}
