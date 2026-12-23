using System.Net;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.EntityFrameworkCore;
using ReflectionVector.Api.Controllers;
using ReflectionVector.Api.Data;

var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    WebRootPath = Path.Combine(AppContext.BaseDirectory, "wwwroot")
});

// За HTTPS-терминатором (Caddy/nginx в docker-compose) схема запроса приходит как http —
// доверяем заголовкам X-Forwarded-* от внутренних адресов, чтобы ограничение частоты форм
// видело реальный IP клиента, а приложение знало, что запрос пришёл по HTTPS.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = Microsoft.AspNetCore.HttpOverrides.ForwardedHeaders.XForwardedFor
        | Microsoft.AspNetCore.HttpOverrides.ForwardedHeaders.XForwardedProto;
    options.KnownNetworks.Clear();
    options.KnownProxies.Clear();
});

// Локальные секреты разработчика (не коммитятся): backend/appsettings.Development.json и user-secrets.
if (builder.Environment.IsDevelopment())
{
    builder.Configuration.AddJsonFile(
        Path.Combine(builder.Environment.ContentRootPath, "appsettings.Development.json"),
        optional: true,
        reloadOnChange: true);
    builder.Configuration.AddUserSecrets<Program>(optional: true);
}

// Каталог с БД и загрузками: локально backend/App_Data, в контейнере — /app/App_Data (том).
var dataDir = builder.Configuration["App:DataDir"] is { Length: > 0 } configuredDataDir
    ? configuredDataDir
    : Path.Combine(builder.Environment.ContentRootPath, "App_Data");
Directory.CreateDirectory(dataDir);

// Строка подключения: ConnectionStrings:Default или CONNECTIONSTRINGS__DEFAULT (из env);
// относительный путь Data Source=... разрешаем относительно dataDir.
var configuredConnection = builder.Configuration.GetConnectionString("Default");
var connectionString = string.IsNullOrWhiteSpace(configuredConnection)
    ? $"Data Source={Path.Combine(dataDir, "reflectionvector.db")}"
    : ResolveSqliteConnectionString(configuredConnection, dataDir);

builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlite(connectionString));

builder.Services
    .AddAuthentication("ReflectionVectorAdmin")
    .AddCookie("ReflectionVectorAdmin", options =>
    {
        options.Cookie.Name = "rv.admin";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        options.ExpireTimeSpan = TimeSpan.FromHours(8);
        options.SlidingExpiration = true;
        options.Events = new CookieAuthenticationEvents
        {
            // Для API не делаем редирект на страницу логина — возвращаем 401.
            OnRedirectToLogin = context =>
            {
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy => policy.RequireAuthenticatedUser().RequireRole("Admin"));
});

builder.Services.Configure<FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = 64L * 1024 * 1024;
});

// Загрузки храним в App_Data/uploads (рядом с БД), а не в bin/.../wwwroot:
// так файлы не пропадут при clean/publish и не попадут в git (а в Docker — лежат на томе).
var uploadsPath = Path.Combine(dataDir, "uploads");
Directory.CreateDirectory(uploadsPath);
builder.Services.Configure<AdminUploadsController.UploadOptions>(o => o.UploadsPath = uploadsPath);

builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();

await SeedData.InitializeAsync(app.Services);

// Обработка X-Forwarded-* должна идти до всего остального.
app.UseForwardedHeaders();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseAuthentication();
app.UseAuthorization();

// Раздача загруженных файлов: /uploads/<guid>.<ext> из App_Data/uploads.
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(uploadsPath),
    RequestPath = "/uploads"
});

app.MapControllers();

app.Run();

/// <summary>
/// Разрешает относительный путь Data Source=... относительно каталога данных,
/// абсолютные пути и :memory: оставляет как есть.
/// </summary>
static string ResolveSqliteConnectionString(string connectionString, string dataDir)
{
    var builder = new Microsoft.Data.Sqlite.SqliteConnectionStringBuilder(connectionString);
    if (!string.IsNullOrWhiteSpace(builder.DataSource)
        && !Path.IsPathRooted(builder.DataSource)
        && !builder.DataSource.Equals(":memory:", StringComparison.OrdinalIgnoreCase))
    {
        builder.DataSource = Path.Combine(dataDir, builder.DataSource);
    }
    return builder.ToString();
}
