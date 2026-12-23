namespace ReflectionVector.Api.Models;

/// <summary>Локальный перевод текстового поля: обязательная русская версия + опциональная английская.</summary>
public sealed class LocalizedText
{
    public string Ru { get; set; } = string.Empty;
    public string? En { get; set; }
}

/// <summary>Локальный перевод HTML-поля (описание группы, текст новости).</summary>
public sealed class LocalizedHtml
{
    public string Ru { get; set; } = string.Empty;
    public string? En { get; set; }
}

/// <summary>Ссылка на внешнюю площадку (Instagram, YouTube, VK, Яндекс.Диск и т.п.).</summary>
public sealed class LinkDto
{
    public string Label { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
}

/// <summary>Контакты группы: e-mail, телефон и ссылки на каналы/соцсети.</summary>
public sealed class ContactsDto
{
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? MaxChannelUrl { get; set; }
    public string? TelegramUrl { get; set; }
    public string? VkUrl { get; set; }
    public string? InstagramUrl { get; set; }
    public List<LinkDto> StreamingLinks { get; set; } = new();
}
