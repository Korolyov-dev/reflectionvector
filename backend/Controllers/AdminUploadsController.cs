using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using ReflectionVector.Api.Dtos;

namespace ReflectionVector.Api.Controllers;

/// <summary>Загрузка файлов (лого, фото, обложки, mp3). Файлы сохраняются в App_Data/uploads.</summary>
[ApiController]
[Route("api/v1/admin/uploads")]
[Authorize(Policy = "AdminOnly")]
public sealed class AdminUploadsController(IOptions<AdminUploadsController.UploadOptions> options) : ControllerBase
{
    /// <summary>Каталог загрузок; задаётся в Program.cs (App_Data/uploads, в Docker — на томе).</summary>
    public sealed class UploadOptions
    {
        public string UploadsPath { get; set; } = string.Empty;
    }

    private const long MaxFileSize = 64L * 1024 * 1024;

    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg",
        ".mp3", ".ogg", ".wav", ".m4a", ".mp4", ".webm", ".pdf"
    };

    private static readonly HashSet<string> AllowedMimeTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml",
        "audio/mpeg", "audio/ogg", "audio/wav", "audio/x-wav", "audio/mp4", "audio/m4a",
        "video/mp4", "video/webm", "application/pdf", "application/octet-stream"
    };

    [HttpPost]
    [RequestSizeLimit(MaxFileSize)]
    public async Task<IActionResult> Upload(IFormFile file)
    {
        if (file is null || file.Length == 0)
            return BadRequest(new { error = "Файл не выбран." });
        if (file.Length > MaxFileSize)
            return BadRequest(new { error = "Файл слишком большой (максимум 64 МБ)." });

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (string.IsNullOrEmpty(extension) || !AllowedExtensions.Contains(extension))
            return BadRequest(new { error = "Недопустимый тип файла." });
        if (!string.IsNullOrEmpty(file.ContentType) && !AllowedMimeTypes.Contains(file.ContentType))
            return BadRequest(new { error = "Недопустимый тип содержимого файла." });

        // Каталог загрузок берём из настроек (Program.cs): локально App_Data/uploads, в Docker — том.
        var uploadsDir = options.Value.UploadsPath;
        Directory.CreateDirectory(uploadsDir);

        var fileName = $"{Guid.NewGuid():N}{extension}";
        var fullPath = Path.Combine(uploadsDir, fileName);
        await using (var stream = System.IO.File.Create(fullPath))
        {
            await file.CopyToAsync(stream);
        }

        return Ok(new UploadResult($"/uploads/{fileName}"));
    }
}
