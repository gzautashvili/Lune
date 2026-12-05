using LUNE_API.Contracts.Tables;
using FluentValidation;

namespace LUNE_API.Validators.Tables;

public sealed class TableValidator : AbstractValidator<TableRequest>
{
    public TableValidator()
    {
        RuleFor(x => x.Number).GreaterThan(0);
        RuleFor(x => x.Seats).InclusiveBetween(1, 20);
        RuleFor(x => x.PositionX).InclusiveBetween(0, 20);
        RuleFor(x => x.PositionY).InclusiveBetween(0, 20);
    }
}
