using System.ComponentModel.DataAnnotations;
using ReflectionVector.Api.Models;

namespace ReflectionVector.Api.Dtos;

// ---------- Афиша ----------

public sealed class ConcertUpsertDto
{
    [Required]
    public DateTime StartsAt { get; set; }

    [Required, StringLength(200)]
    public string Venue { get; set; } = string.Empty;

    [StringLength(200)]
    public string? VenueEn { get; set; }

    [Required, StringLength(100)]
    public string City { get; set; } = string.Empty;

    [StringLength(100)]
    public string? CityEn { get; set; }

    [Url, StringLength(500)]
    public string? TicketUrl { get; set; }

    [StringLength(2000)]
    public string? Description { get; set; }

    [StringLength(2000)]
    public string? DescriptionEn { get; set; }

    public ConcertStatus Status { get; set; } = ConcertStatus.Upcoming;
}

// ---------- Релизы и треки ----------

public sealed class ReleaseUpsertDto
{
    [Required, StringLength(200)]
    public string Title { get; set; } = string.Empty;

    [StringLength(200)]
    public string? TitleEn { get; set; }

    public DateTime ReleaseDate { get; set; } = DateTime.UtcNow;

    [StringLength(500)]
    public string? CoverImageUrl { get; set; }

    [StringLength(4000)]
    public string? Description { get; set; }

    [StringLength(4000)]
    public string? DescriptionEn { get; set; }

    public List<LinkDto> Links { get; set; } = new();
}

public sealed class TrackUpsertDto
{
    [Required, StringLength(200)]
    public string Title { get; set; } = string.Empty;

    [StringLength(200)]
    public string? TitleEn { get; set; }

    [Required, StringLength(500)]
    public string AudioUrl { get; set; } = string.Empty;

    [Range(0, 86400)]
    public int DurationSeconds { get; set; }

    public int SortOrder { get; set; }
}

// ---------- Новости ----------

public sealed class NewsUpsertDto
{
    [Required, StringLength(300)]
    public string Title { get; set; } = string.Empty;

    [StringLength(300)]
    public string? TitleEn { get; set; }

    [Required, StringLength(20000)]
    public string Body { get; set; } = string.Empty;

    [StringLength(20000)]
    public string? BodyEn { get; set; }

    [StringLength(500)]
    public string? CoverImageUrl { get; set; }

    public DateTime PublishedAt { get; set; } = DateTime.UtcNow;

    public bool IsPublished { get; set; } = true;
}

// ---------- Медиа ----------

public sealed class MediaUpsertDto
{
    public MediaType Type { get; set; } = MediaType.Photo;

    [Required, StringLength(500)]
    public string Url { get; set; } = string.Empty;

    [StringLength(500)]
    public string? ExternalUrl { get; set; }

    [StringLength(200)]
    public string? Title { get; set; }

    [StringLength(200)]
    public string? TitleEn { get; set; }

    [StringLength(1000)]
    public string? Description { get; set; }

    [StringLength(1000)]
    public string? DescriptionEn { get; set; }

    public int SortOrder { get; set; }
}

// ---------- Состав ----------

public sealed class BandMemberUpsertDto
{
    [Required, StringLength(200)]
    public string Name { get; set; } = string.Empty;

    [StringLength(200)]
    public string? NameEn { get; set; }

    [Required, StringLength(200)]
    public string Role { get; set; } = string.Empty;

    [StringLength(200)]
    public string? RoleEn { get; set; }

    [StringLength(4000)]
    public string? Bio { get; set; }

    [StringLength(4000)]
    public string? BioEn { get; set; }

    [StringLength(500)]
    public string? PhotoUrl { get; set; }

    public int SortOrder { get; set; }
}

// ---------- Настройки сайта ----------

public sealed class SiteContentDto
{
    [Required]
    public LocalizedHtml Description { get; set; } = new();

    [Required]
    public ContactsDto Contacts { get; set; } = new();
}

// ---------- Ответ загрузки файла ----------

public sealed record UploadResult(string Url);
