using Microsoft.EntityFrameworkCore;
using ReflectionVector.Api.Models;
using ReflectionVector.Api.Services;

namespace ReflectionVector.Api.Data;

public static class SeedData
{
    public const string AdminUserName = "admin";

    /// <summary>
    /// Наполняет БД при старте: создаёт единственного администратора
    /// (пароль из конфигурации Admin:Password, иначе из env REFLECTIONVECTOR_ADMIN_PASSWORD)
    /// и пустые настройки сайта.
    /// </summary>
    public static async Task InitializeAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("SeedData");

        await db.Database.EnsureCreatedAsync();

        if (!await db.AdminUsers.AnyAsync())
        {
            var password = config["Admin:Password"];
            if (string.IsNullOrWhiteSpace(password))
            {
                password = Environment.GetEnvironmentVariable("REFLECTIONVECTOR_ADMIN_PASSWORD");
            }
            if (string.IsNullOrWhiteSpace(password))
            {
                // Пароль не задан — генерируем временный и выводим в лог, чтобы не оставлять пустой доступ.
                password = Guid.NewGuid().ToString("N")[..16];
                logger.LogWarning("Admin:Password не задан — сгенерирован временный пароль администратора: {Password}", password);
            }

            db.AdminUsers.Add(new AdminUser
            {
                UserName = AdminUserName,
                PasswordHash = AdminAuthService.HashPassword(password)
            });
            await db.SaveChangesAsync();
            logger.LogInformation("Создан администратор {UserName}.", AdminUserName);
        }

        // Базовые настройки сайта: пустые, чтобы фронт мог ориентироваться на наличие ключей.
        var defaults = new Dictionary<string, string>
        {
            ["description"] = "{\"ru\":\"\",\"en\":\"\"}",
            ["contacts"] = "{\"email\":\"\",\"phone\":\"\",\"maxChannelUrl\":null,\"telegramUrl\":null,\"vkUrl\":null,\"instagramUrl\":null,\"streamingLinks\":[]}"
        };
        foreach (var (key, json) in defaults)
        {
            if (!await db.SiteSettings.AnyAsync(s => s.Key == key))
            {
                db.SiteSettings.Add(new SiteSetting { Key = key, ValueJson = json });
            }
        }
        await db.SaveChangesAsync();
    }
}
