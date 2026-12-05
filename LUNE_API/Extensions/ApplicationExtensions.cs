namespace LUNE_API.Extensions;

public static class ApplicationExtensions
{
    public static WebApplication UseApplication(this WebApplication app)
    {
        app.UseExceptionHandler();
        app.UseStatusCodePages();

        app.UseDocumentation();

        app.UseHttpsRedirection();

        app.UseAuthentication();
        app.UseRateLimiter();
        app.UseAuthorization();

        app.MapControllers();

        return app;
    }
}