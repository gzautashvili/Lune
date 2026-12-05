using LUNE_API.Contracts.Reviews;
using FluentValidation;

namespace LUNE_API.Validators.Reviews;

public sealed class ReviewFilterValidator : AbstractValidator<ReviewFilter>
{
    public ReviewFilterValidator()
    {
        RuleFor(x => x.Page).GreaterThanOrEqualTo(1);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 30);
        RuleFor(x => x.Rating).InclusiveBetween(1, 5);
    }
}
