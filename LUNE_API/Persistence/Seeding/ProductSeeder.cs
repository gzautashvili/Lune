using Microsoft.EntityFrameworkCore;
using LUNE_API.Domain.Entities;

namespace LUNE_API.Persistence.Seeding;

// Depends on CategorySeeder and AllergenSeeder: categories and allergens are looked up by name.
public static class ProductSeeder
{
    public static async Task SeedAsync(DataContext context, CancellationToken cancellationToken)
    {
        if (await context.Products.AnyAsync(cancellationToken)) return;

        var categories = await context.Categories.ToDictionaryAsync(c => c.Name, cancellationToken);
        var allergens = await context.Allergens.ToDictionaryAsync(a => a.Name, cancellationToken);

        var products = Menu.Select(item => Product.Create(
            item.Name,
            item.Description,
            item.Price,
            item.ImageUrl,
            categories[item.Category].Id,
            item.IsVegetarian,
            item.IsVegan,
            item.Allergens.Select(name => allergens[name])
        ));

        context.Products.AddRange(products);

        await context.SaveChangesAsync(cancellationToken);
    }

    private sealed record ProductSeed(
        string Category,
        string Name,
        decimal Price,
        bool IsVegetarian,
        bool IsVegan,
        string[] Allergens,
        string Description,
        string ImageUrl
    );

    private static readonly ProductSeed[] Menu =
    [
        // Starters
        new("Starters", "Escargots de Bourgogne", 32.00m, false, false, ["Molluscs", "Dairy", "Gluten"],
            "Six Burgundy snails baked in their shells with garlic, parsley and butter, served sizzling with toasted baguette to soak up the herb butter.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/Caracoles-del-restaurante-granero.jpg/960px-Caracoles-del-restaurante-granero.jpg"),

        new("Starters", "Steak Tartare", 34.00m, false, false, ["Eggs", "Mustard"],
            "Hand-cut raw beef seasoned with shallots, capers, cornichons and Dijon mustard, topped with a raw egg yolk and served with toasted bread.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Classic_steak_tartare.jpg/960px-Classic_steak_tartare.jpg"),

        new("Starters", "Salade Niçoise", 26.00m, false, false, ["Fish", "Eggs", "Mustard"],
            "A salad from Nice with tuna, soft-boiled egg, green beans, tomatoes, new potatoes, black olives and anchovies, dressed with olive oil vinaigrette.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/Nizza-Salat_an_der_F_Mittelmeerk%C3%BCste.JPG/960px-Nizza-Salat_an_der_F_Mittelmeerk%C3%BCste.JPG"),

        new("Starters", "Pâté en Croûte", 24.00m, false, false, ["Gluten", "Eggs", "Mustard"],
            "Country pork and chicken pâté baked in a golden pastry crust, sliced and served with cornichons, pickled onions and Dijon mustard.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/Pates_p1150435.jpg/960px-Pates_p1150435.jpg"),


        // Soups
        new("Soups", "French Onion Soup", 22.00m, false, false, ["Gluten", "Dairy", "Celery", "Sulphites"],
            "Onions slowly caramelised and simmered in beef broth with white wine, topped with a slice of bread and melted Gruyère.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/Soupe_%C3%A0_l%27oignon.jpg/960px-Soupe_%C3%A0_l%27oignon.jpg"),

        new("Soups", "Bouillabaisse", 48.00m, false, false, ["Fish", "Shellfish", "Celery"],
            "The fish stew of Marseille: white fish, prawns and mussels in a saffron and fennel broth, served with rouille and croutons.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/24/Bullabessa.jpg/960px-Bullabessa.jpg"),

        new("Soups", "Vichyssoise", 18.00m, true, false, ["Dairy", "Celery"],
            "A smooth, chilled soup of leeks, potatoes and cream, finished with chopped chives.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Vichyssoise.jpg/960px-Vichyssoise.jpg"),


        // Mains
        new("Mains", "Boeuf Bourguignon", 52.00m, false, false, ["Celery", "Sulphites"],
            "Beef braised for hours in Burgundy red wine with mushrooms, pearl onions and bacon, served with buttery mashed potatoes.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/29/Beef_bourguignon_NYT.jpg/960px-Beef_bourguignon_NYT.jpg"),

        new("Mains", "Coq au Vin", 46.00m, false, false, ["Celery", "Sulphites"],
            "Chicken slowly cooked in red wine with mushrooms, bacon lardons and baby onions, a bistro classic.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/Gourmet_coq_au_vin.jpg/960px-Gourmet_coq_au_vin.jpg"),

        new("Mains", "Duck Confit", 54.00m, false, false, [],
            "A duck leg cooked slowly in its own fat until tender, then crisped in the oven and served with garlic potatoes and a green salad.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/60/Confitdecanard.jpg/960px-Confitdecanard.jpg"),

        new("Mains", "Steak Frites", 58.00m, false, false, ["Eggs", "Dairy"],
            "Grilled entrecôte with crispy French fries and a classic béarnaise sauce.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Reel_and_Brand_-_September_2021_-_Sarah_Stierch_05.jpg/960px-Reel_and_Brand_-_September_2021_-_Sarah_Stierch_05.jpg"),

        new("Mains", "Sole Meunière", 64.00m, false, false, ["Fish", "Dairy", "Gluten"],
            "Whole sole dusted in flour and pan-fried in brown butter with lemon and parsley, served with steamed potatoes.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0d/Sole_meuniere_%284689490702%29.jpg/960px-Sole_meuniere_%284689490702%29.jpg"),

        new("Mains", "Moules Frites", 44.00m, false, false, ["Molluscs", "Dairy", "Celery", "Sulphites"],
            "A pot of mussels steamed with white wine, shallots, garlic and cream, served with French fries.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/58/Moules-frites_at_Chez_Leon_in_Brussels.jpg/960px-Moules-frites_at_Chez_Leon_in_Brussels.jpg"),

        new("Mains", "Ratatouille", 30.00m, true, true, [],
            "A Provençal vegetable stew of eggplant, zucchini, peppers and tomatoes with garlic, thyme and olive oil.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Ratatouille_home_cooked.jpg/960px-Ratatouille_home_cooked.jpg"),


        // Desserts
        new("Desserts", "Crème Brûlée", 18.00m, true, false, ["Dairy", "Eggs"],
            "Vanilla custard under a thin layer of caramelised sugar that cracks under the spoon.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/2014_0531_Cr%C3%A8me_br%C3%BBl%C3%A9e_Doi_Mae_Salong_%28cropped%29.jpg/960px-2014_0531_Cr%C3%A8me_br%C3%BBl%C3%A9e_Doi_Mae_Salong_%28cropped%29.jpg"),

        new("Desserts", "Tarte Tatin", 20.00m, true, false, ["Gluten", "Dairy", "Eggs"],
            "An upside-down caramelised apple tart on buttery pastry, served warm with crème fraîche.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Franse_tarte_tatin.jpg/960px-Franse_tarte_tatin.jpg"),

        new("Desserts", "Chocolate Mousse", 18.00m, true, false, ["Dairy", "Eggs"],
            "A light, airy mousse of dark chocolate, finished with a little whipped cream.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/Chocolate_coffee_mousse.jpg/960px-Chocolate_coffee_mousse.jpg"),

        new("Desserts", "Profiteroles", 22.00m, true, false, ["Gluten", "Dairy", "Eggs"],
            "Choux pastry puffs filled with vanilla ice cream and covered with warm chocolate sauce.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Paris_2e_-_Rue_Vivienne_-_Restaurant_Le_Vaudeville_-_Profiteroles_au_chocolat.jpg/960px-Paris_2e_-_Rue_Vivienne_-_Restaurant_Le_Vaudeville_-_Profiteroles_au_chocolat.jpg"),

        new("Desserts", "Strawberry Sorbet", 14.00m, true, true, [],
            "A refreshing sorbet of ripe strawberries, made without dairy or eggs.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3f/Strawberry_sorbet_zoomed.jpg/960px-Strawberry_sorbet_zoomed.jpg"),


        // Wine
        new("Wine", "Bordeaux Rouge (glass)", 24.00m, true, false, ["Sulphites"],
            "A medium-bodied red blend of Merlot and Cabernet Sauvignon with notes of blackcurrant and cedar. 150 ml.",
            "https://thumb.wikimedia.org/wikipedia/en/thumb/c/c0/Red_Wine_Glass.jpg/960px-Red_Wine_Glass.jpg"),

        new("Wine", "Chablis (glass)", 26.00m, true, false, ["Sulphites"],
            "A crisp, dry Chardonnay from northern Burgundy with green apple and mineral notes. 150 ml.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/White_Wine_Glas.jpg/960px-White_Wine_Glas.jpg"),

        new("Wine", "Champagne Brut (glass)", 38.00m, true, false, ["Sulphites"],
            "Dry sparkling wine from Champagne with fine bubbles and notes of citrus and brioche. 125 ml.",
            "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Glass_of_champagne.jpg/960px-Glass_of_champagne.jpg")
    ];
}
