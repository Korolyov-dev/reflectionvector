using System.Collections.Concurrent;
using Microsoft.AspNetCore.Mvc;
using ReflectionVector.Api.Data;
using ReflectionVector.Api.Dtos;
using ReflectionVector.Api.Models;

namespace ReflectionVector.Api.Controllers;

[ApiController]
[Route("api/v1/forms")]
public sealed class FormsController(AppDbContext db, ILogger<FormsController> logger) : ControllerBase
{
    /// <summary>Простое ограничение частоты: не более MaxSubmissionsPerWindow отправок с одного IP за окно.</summary>
    private const int MaxSubmissionsPerWindow = 5;
    private static readonly TimeSpan RateWindow = TimeSpan.FromMinutes(10);

    private static readonly ConcurrentDictionary<string, (DateTime WindowStart, int Count)> RateLimits = new();

    private bool IsRateLimited(string key)
    {
        var now = DateTime.UtcNow;
        var entry = RateLimits.AddOrUpdate(
            key,
            _ => (now, 1),
            (_, e) => now - e.WindowStart > RateWindow ? (now, 1) : (e.WindowStart, e.Count + 1));
        return entry.Count > MaxSubmissionsPerWindow;
    }

    private static bool IsHoneypotTriggered(string? website) => !string.IsNullOrWhiteSpace(website);

    private string ClientKey()
    {
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return $"{ip}:{Request.Path}";
    }

    private static string Trimmed(string? value, int maxLength)
    {
        var trimmed = (value ?? string.Empty).Trim();
        return trimmed.Length <= maxLength ? trimmed : trimmed[..maxLength];
    }

    private static bool IsPlausiblePhone(string phone)
    {
        var digits = new string(phone.Where(char.IsDigit).ToArray());
        return digits.Length >= 10 && digits.Length <= 15;
    }

    /// <summary>Форма «Заказать выступление»: имя, телефон, комментарий (необязательно).</summary>
    [HttpPost("orders")]
    public async Task<ActionResult<SubmissionResult>> SubmitOrder([FromBody] SubmitOrderDto dto)
    {
        // Ловушка для ботов: отвечаем успехом, но ничего не сохраняем.
        if (IsHoneypotTriggered(dto.Website)) return Ok(new SubmissionResult(0));

        var phone = Trimmed(dto.Phone, 50);
        if (!IsPlausiblePhone(phone))
            return BadRequest(new { error = "Укажите корректный телефон." });

        if (IsRateLimited(ClientKey()))
            return StatusCode(StatusCodes.Status429TooManyRequests, new { error = "Слишком много попыток. Попробуйте позже." });

        var entity = new OrderRequest
        {
            Name = Trimmed(dto.Name, 200),
            Phone = phone,
            Comment = string.IsNullOrWhiteSpace(dto.Comment) ? null : Trimmed(dto.Comment, 2000)
        };
        db.OrderRequests.Add(entity);
        await db.SaveChangesAsync();
        logger.LogInformation("Новый заказ №{Id}.", entity.Id);
        return Ok(new SubmissionResult(entity.Id));
    }

    /// <summary>Форма обращений: имя, контакт для ответа, текст сообщения.</summary>
    [HttpPost("messages")]
    public async Task<ActionResult<SubmissionResult>> SubmitMessage([FromBody] SubmitMessageDto dto)
    {
        if (IsHoneypotTriggered(dto.Website)) return Ok(new SubmissionResult(0));

        if (IsRateLimited(ClientKey()))
            return StatusCode(StatusCodes.Status429TooManyRequests, new { error = "Слишком много попыток. Попробуйте позже." });

        var entity = new Message
        {
            Name = Trimmed(dto.Name, 200),
            Contact = Trimmed(dto.Contact, 300),
            Body = Trimmed(dto.Body, 5000)
        };
        db.Messages.Add(entity);
        await db.SaveChangesAsync();
        logger.LogInformation("Новое обращение №{Id}.", entity.Id);
        return Ok(new SubmissionResult(entity.Id));
    }
}
