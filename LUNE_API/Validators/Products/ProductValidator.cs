using LUNE_API.Contracts.Products;
using FluentValidation;

namespace LUNE_API.Validators.Products;

public sealed class ProductValidator : AbstractValidator<ProductRequest>
{
    public ProductValidator()
    {
        RuleFor(x => x.Price).GreaterThan(0).PrecisionScale(10, 2, true);
        RuleFor(x => x.Description).NotEmpty().MaximumLength(1000);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
        RuleFor(x => x.CategoryId).NotEmpty();
        RuleFor(x => x.AllergenIds).NotNull();

        RuleFor(x => x.ImageUrl).NotEmpty().MaximumLength(500)
            .Must(url => Uri.TryCreate(url, UriKind.Absolute, out var uri) && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp))
            .WithMessage("'Image Url' must be a valid http or https URL.");

        RuleFor(x => x.IsVegetarian).Equal(true).When(x => x.IsVegan)
            .WithMessage("A vegan dish must also be vegetarian.");
    }
}
