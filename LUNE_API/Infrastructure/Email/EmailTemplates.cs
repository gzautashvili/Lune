using System.Net;

namespace LUNE_API.Infrastructure.Email;

public sealed class EmailTemplates
{
    private static readonly string Folder = Path.Combine(AppContext.BaseDirectory, "Infrastructure", "Email", "Templates");

    public string Render(string template, IReadOnlyDictionary<string, string> values)
    {
        var html = Read("_Layout")
            .Replace("{{Content}}", Read(template))
            .Replace("{{BookingDetails}}", Read("_BookingDetails"));

        foreach (var (key, value) in values)
            html = html.Replace("{{" + key + "}}", WebUtility.HtmlEncode(value));

        return html;
    }

    private static string Read(string template) => File.ReadAllText(Path.Combine(Folder, template + ".html"));
}
