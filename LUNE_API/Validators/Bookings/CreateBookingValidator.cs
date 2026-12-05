using LUNE_API.Contracts.Bookings;
using FluentValidation;

namespace LUNE_API.Validators.Bookings;

public sealed class CreateBookingValidator : AbstractValidator<CreateBookingRequest>
{
    public CreateBookingValidator()
    {
        RuleFor(x => x.StartsAt).NotEmpty();
        RuleFor(x => x.Guests).GreaterThan(0);
        RuleFor(x => x.TableId).NotEmpty();
        RuleFor(x => x.GuestName).NotEmpty().MaximumLength(100);

        RuleFor(x => x.GuestPhone)
            .NotEmpty()
            .Matches(@"^\+[1-9][0-9]{7,14}$")
            .WithMessage("Phone number must be in international format, for example +995555123456.");

        RuleFor(x => x.GuestEmail).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Occasion).IsInEnum();
        RuleFor(x => x.Note).MaximumLength(500);
    }
}