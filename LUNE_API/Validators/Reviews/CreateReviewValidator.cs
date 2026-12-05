using LUNE_API.Contracts.Reviews;
using FluentValidation;

namespace LUNE_API.Validators.Reviews;

public sealed class CreateReviewValidator : AbstractValidator<CreateReviewRequest>
{
    public CreateReviewValidator()
    {
        RuleFor(x => x.BookingCode).NotEmpty().MaximumLength(7);
        RuleFor(x => x.Rating).InclusiveBetween(1, 5);
        RuleFor(x => x.Text).NotEmpty().Length(10, 2000);
    }
}
