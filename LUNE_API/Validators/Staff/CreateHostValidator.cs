using LUNE_API.Contracts.Staff;
using FluentValidation;

namespace LUNE_API.Validators.Staff;

public sealed class CreateHostValidator : AbstractValidator<CreateHostRequest>
{
    public CreateHostValidator()
    {
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);

        RuleFor(x => x.PhoneNumber)
            .NotEmpty()
            .Matches(@"^\+[1-9][0-9]{7,14}$")
            .WithMessage("Phone number must be in international format, for example +995555123456.");

        RuleFor(x => x.Password).NotEmpty().MinimumLength(8).MaximumLength(100);
    }
}
