using LUNE_API.Contracts.Restaurant;
using FluentValidation;

namespace LUNE_API.Validators.Restaurant;

public sealed class UpdateSettingsValidator : AbstractValidator<UpdateSettingsRequest>
{
    public UpdateSettingsValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Address).NotEmpty().MaximumLength(300);

        RuleFor(x => x.Phone)
            .NotEmpty()
            .Matches(@"^\+[1-9][0-9]{7,14}$")
            .WithMessage("Phone number must be in international format, for example +995322001122.");

        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);

        RuleFor(x => x.BookingIntervalMinutes)
            .Must(x => x is 15 or 30 or 60)
            .WithMessage("Booking interval must be 15, 30 or 60 minutes.");

        RuleFor(x => x.BookingDurationMinutes)
            .InclusiveBetween(60, 240)
            .Must((req, duration) => req.BookingIntervalMinutes > 0 && duration % req.BookingIntervalMinutes == 0)
            .WithMessage("Booking duration must be a multiple of the booking interval.");

        RuleFor(x => x.MinMinutesAhead).InclusiveBetween(0, 1440);
        RuleFor(x => x.MaxDaysAhead).InclusiveBetween(1, 365);
        RuleFor(x => x.MaxGuests).InclusiveBetween(1, 20);
        RuleFor(x => x.ChangeDeadlineHours).InclusiveBetween(0, 72);
        RuleFor(x => x.OpensAt)
            .Must((req, opensAt) => opensAt.Second == 0 && req.BookingIntervalMinutes > 0 && opensAt.Minute % req.BookingIntervalMinutes == 0)
            .WithMessage("The opening time must fall on the booking interval, for example 12:00 or 12:30.");

        RuleFor(x => x.ClosesAt)
            .GreaterThan(x => x.OpensAt).WithMessage("The closing time must be after the opening time.")
            .Must((req, closesAt) => (closesAt - req.OpensAt).TotalMinutes >= req.BookingDurationMinutes)
            .WithMessage("The restaurant must be open at least as long as one booking lasts.");
    }
}
