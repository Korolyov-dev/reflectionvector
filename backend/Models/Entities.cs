using ReflectionVector.Api.Models;

namespace ReflectionVector.Api.Models;

/// <summary>Единственная учётная запись администратора (админка — один аккаунт).</summary>
public class AdminUser
{
    public int Id { get; set; }

    /// <summary>Логин, совпадает с email.</summary>
    public string UserName { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>Концерт / событие афиши. Переводимые поля — плоские (ru/en), чтобы было просто редактировать в админке.</summary>
public class Concert
{
    public int Id { get; set; }

    public DateTime StartsAt { get; set; }

    public string Venue { get; set; } = string.Empty;
    public string? VenueEn { get; set; }

    public string City { get; set; } = string.Empty;
    public string? CityEn { get; set; }

    public string? TicketUrl { get; set; }

    public string? Description { get; set; }
    public string? DescriptionEn { get; set; }

    /// <summary>Анонс / состоялось / отменено</summary>
    public ConcertStatus Status { get; set; } = ConcertStatus.Upcoming;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public enum ConcertStatus
{
    Upcoming = 0,
    Past = 1,
    Cancelled = 2
}

/// <summary>Релиз (альбом, EP, сингл) — обёртка для треков.</summary>
public class Release
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;
    public string? TitleEn { get; set; }

    public DateTime ReleaseDate { get; set; }

    public string? CoverImageUrl { get; set; }

    public string? Description { get; set; }
    public string? DescriptionEn { get; set; }

    /// <summary>Ссылки на площадки (VK Музыка, Яндекс Музыка, YouTube и т.п.).</summary>
    public List<LinkDto> Links { get; set; } = new();

    public List<Track> Tracks { get; set; } = new();

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>Трек внутри релиза. MP3-файл хранится на сервере (папка wwwroot/uploads).</summary>
public class Track
{
    public int Id { get; set; }

    public int ReleaseId { get; set; }

    /// <summary>Обратная навигация EF; в JSON не сериализуется, чтобы не было цикла Release → Tracks → Release.</summary>
    [System.Text.Json.Serialization.JsonIgnore]
    public Release? Release { get; set; }

    public string Title { get; set; } = string.Empty;
    public string? TitleEn { get; set; }

    public string AudioUrl { get; set; } = string.Empty;

    /// <summary>Длительность в секундах.</summary>
    public int DurationSeconds { get; set; }

    public int SortOrder { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>Новость / пост.</summary>
public class NewsPost
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;
    public string? TitleEn { get; set; }

    public string Body { get; set; } = string.Empty;
    public string? BodyEn { get; set; }

    public string? CoverImageUrl { get; set; }

    public DateTime PublishedAt { get; set; } = DateTime.UtcNow;

    public bool IsPublished { get; set; } = true;
}

/// <summary>Фото или видео в галерее/медиа. Либо файл (FileUrl), либо внешняя ссылка (ExternalUrl — VK/RuTube/YouTube).</summary>
public class MediaItem
{
    public int Id { get; set; }

    public MediaType Type { get; set; } = MediaType.Photo;

    public string Url { get; set; } = string.Empty;

    /// <summary>Для видео — ссылка на страницу площадки (VK, RuTube, YouTube и т.п.).</summary>
    public string? ExternalUrl { get; set; }

    public string? Title { get; set; }
    public string? TitleEn { get; set; }

    public string? Description { get; set; }
    public string? DescriptionEn { get; set; }

    public int SortOrder { get; set; }
}

public enum MediaType
{
    Photo = 0,
    Video = 1
}

/// <summary>Участник группы.</summary>
public class BandMember
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;
    public string? NameEn { get; set; }

    public string Role { get; set; } = string.Empty;
    public string? RoleEn { get; set; }

    public string? Bio { get; set; }
    public string? BioEn { get; set; }

    public string? PhotoUrl { get; set; }

    public int SortOrder { get; set; }
}

/// <summary>Одно поле ключ→значение с переводимым и нетекстовым содержимым (описание группы, контакты, соцсети и т.п.).
/// Здесь храним только JSON-блоки общих настроек сайта.</summary>
public class SiteSetting
{
    public int Id { get; set; }

    public string Key { get; set; } = string.Empty;

    /// <summary>JSON-значение (LocalizedText / LocalizedHtml / ContactsDto).</summary>
    public string ValueJson { get; set; } = string.Empty;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>Заказ: «пригласить выступить / заказать выступление». Минимум — имя + телефон, комментарий необязательный.</summary>
public class OrderRequest
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Phone { get; set; } = string.Empty;

    public string? Comment { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public OrderStatus Status { get; set; } = OrderStatus.New;
}

public enum OrderStatus
{
    New = 0,
    Processed = 1,
    Done = 2,
    Spam = 3
}

/// <summary>Обращение / сообщение: отвечаем посетителю на указанный контакт (e-mail или телефон).</summary>
public class Message
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>Контакт для ответа: e-mail или телефон.</summary>
    public string Contact { get; set; } = string.Empty;

    public string Body { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public MessageStatus Status { get; set; } = MessageStatus.New;
}

public enum MessageStatus
{
    New = 0,
    Answered = 1,
    Done = 2,
    Spam = 3
}
