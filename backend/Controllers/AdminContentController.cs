using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReflectionVector.Api.Data;
using ReflectionVector.Api.Dtos;
using ReflectionVector.Api.Models;

namespace ReflectionVector.Api.Controllers;

/// <summary>Админка: CRUD контента сайта. Доступ — только администратору.</summary>
[ApiController]
[Route("api/v1/admin/content")]
[Authorize(Policy = "AdminOnly")]
public sealed class AdminContentController(AppDbContext db) : ControllerBase
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    // ======================= Афиша =======================

    [HttpGet("concerts")]
    public async Task<IActionResult> GetConcerts() => Ok(await db.Concerts.OrderByDescending(c => c.StartsAt).ToListAsync());

    [HttpGet("concerts/{id:int}")]
    public async Task<IActionResult> GetConcert(int id) => await FindOrNotFound(db.Concerts, id);

    [HttpPost("concerts")]
    public async Task<IActionResult> CreateConcert([FromBody] ConcertUpsertDto dto)
    {
        var concert = new Concert();
        Apply(concert, dto);
        db.Concerts.Add(concert);
        await db.SaveChangesAsync();
        return Ok(concert);
    }

    [HttpPut("concerts/{id:int}")]
    public async Task<IActionResult> UpdateConcert(int id, [FromBody] ConcertUpsertDto dto)
    {
        var concert = await db.Concerts.FindAsync(id);
        if (concert is null) return NotFound();
        Apply(concert, dto);
        await db.SaveChangesAsync();
        return Ok(concert);
    }

    [HttpDelete("concerts/{id:int}")]
    public async Task<IActionResult> DeleteConcert(int id)
    {
        var concert = await db.Concerts.FindAsync(id);
        if (concert is null) return NotFound();
        db.Concerts.Remove(concert);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static void Apply(Concert concert, ConcertUpsertDto dto)
    {
        concert.StartsAt = dto.StartsAt;
        concert.Venue = dto.Venue.Trim();
        concert.VenueEn = dto.VenueEn?.Trim();
        concert.City = dto.City.Trim();
        concert.CityEn = dto.CityEn?.Trim();
        concert.TicketUrl = dto.TicketUrl?.Trim();
        concert.Description = dto.Description?.Trim();
        concert.DescriptionEn = dto.DescriptionEn?.Trim();
        concert.Status = dto.Status;
        concert.UpdatedAt = DateTime.UtcNow;
    }

    // ======================= Релизы =======================

    [HttpGet("releases")]
    public async Task<IActionResult> GetReleases() => Ok(await db.Releases.Include(r => r.Tracks).OrderByDescending(r => r.ReleaseDate).ToListAsync());

    [HttpGet("releases/{id:int}")]
    public async Task<IActionResult> GetRelease(int id)
    {
        var release = await db.Releases.Include(r => r.Tracks).FirstOrDefaultAsync(r => r.Id == id);
        return release is null ? NotFound() : Ok(release);
    }

    [HttpPost("releases")]
    public async Task<IActionResult> CreateRelease([FromBody] ReleaseUpsertDto dto)
    {
        var release = new Release();
        Apply(release, dto);
        db.Releases.Add(release);
        await db.SaveChangesAsync();
        return Ok(release);
    }

    [HttpPut("releases/{id:int}")]
    public async Task<IActionResult> UpdateRelease(int id, [FromBody] ReleaseUpsertDto dto)
    {
        var release = await db.Releases.Include(r => r.Tracks).FirstOrDefaultAsync(r => r.Id == id);
        if (release is null) return NotFound();
        Apply(release, dto);
        await db.SaveChangesAsync();
        return Ok(release);
    }

    [HttpDelete("releases/{id:int}")]
    public async Task<IActionResult> DeleteRelease(int id)
    {
        var release = await db.Releases.FindAsync(id);
        if (release is null) return NotFound();
        db.Releases.Remove(release);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static void Apply(Release release, ReleaseUpsertDto dto)
    {
        release.Title = dto.Title.Trim();
        release.TitleEn = dto.TitleEn?.Trim();
        release.ReleaseDate = dto.ReleaseDate;
        release.CoverImageUrl = dto.CoverImageUrl?.Trim();
        release.Description = dto.Description?.Trim();
        release.DescriptionEn = dto.DescriptionEn?.Trim();
        release.Links = dto.Links ?? new List<LinkDto>();
        release.UpdatedAt = DateTime.UtcNow;
    }

    // ======================= Треки =======================

    [HttpPost("releases/{releaseId:int}/tracks")]
    public async Task<IActionResult> CreateTrack(int releaseId, [FromBody] TrackUpsertDto dto)
    {
        if (!await db.Releases.AnyAsync(r => r.Id == releaseId)) return NotFound();
        var track = new Track { ReleaseId = releaseId };
        Apply(track, dto);
        db.Tracks.Add(track);
        await db.SaveChangesAsync();
        return Ok(track);
    }

    [HttpPut("tracks/{id:int}")]
    public async Task<IActionResult> UpdateTrack(int id, [FromBody] TrackUpsertDto dto)
    {
        var track = await db.Tracks.FindAsync(id);
        if (track is null) return NotFound();
        Apply(track, dto);
        await db.SaveChangesAsync();
        return Ok(track);
    }

    [HttpDelete("tracks/{id:int}")]
    public async Task<IActionResult> DeleteTrack(int id)
    {
        var track = await db.Tracks.FindAsync(id);
        if (track is null) return NotFound();
        db.Tracks.Remove(track);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static void Apply(Track track, TrackUpsertDto dto)
    {
        track.Title = dto.Title.Trim();
        track.TitleEn = dto.TitleEn?.Trim();
        track.AudioUrl = dto.AudioUrl.Trim();
        track.DurationSeconds = dto.DurationSeconds;
        track.SortOrder = dto.SortOrder;
    }

    // ======================= Новости =======================

    [HttpGet("news")]
    public async Task<IActionResult> GetNews() => Ok(await db.NewsPosts.OrderByDescending(n => n.PublishedAt).ToListAsync());

    [HttpGet("news/{id:int}")]
    public async Task<IActionResult> GetNewsPost(int id) => await FindOrNotFound(db.NewsPosts, id);

    [HttpPost("news")]
    public async Task<IActionResult> CreateNews([FromBody] NewsUpsertDto dto)
    {
        var post = new NewsPost();
        Apply(post, dto);
        db.NewsPosts.Add(post);
        await db.SaveChangesAsync();
        return Ok(post);
    }

    [HttpPut("news/{id:int}")]
    public async Task<IActionResult> UpdateNews(int id, [FromBody] NewsUpsertDto dto)
    {
        var post = await db.NewsPosts.FindAsync(id);
        if (post is null) return NotFound();
        Apply(post, dto);
        await db.SaveChangesAsync();
        return Ok(post);
    }

    [HttpDelete("news/{id:int}")]
    public async Task<IActionResult> DeleteNews(int id)
    {
        var post = await db.NewsPosts.FindAsync(id);
        if (post is null) return NotFound();
        db.NewsPosts.Remove(post);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static void Apply(NewsPost post, NewsUpsertDto dto)
    {
        post.Title = dto.Title.Trim();
        post.TitleEn = dto.TitleEn?.Trim();
        post.Body = dto.Body.Trim();
        post.BodyEn = dto.BodyEn?.Trim();
        post.CoverImageUrl = dto.CoverImageUrl?.Trim();
        post.PublishedAt = dto.PublishedAt;
        post.IsPublished = dto.IsPublished;
    }

    // ======================= Медиа =======================

    [HttpGet("media")]
    public async Task<IActionResult> GetMedia() => Ok(await db.MediaItems.OrderBy(m => m.SortOrder).ToListAsync());

    [HttpPost("media")]
    public async Task<IActionResult> CreateMedia([FromBody] MediaUpsertDto dto)
    {
        var item = new MediaItem();
        Apply(item, dto);
        db.MediaItems.Add(item);
        await db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpPut("media/{id:int}")]
    public async Task<IActionResult> UpdateMedia(int id, [FromBody] MediaUpsertDto dto)
    {
        var item = await db.MediaItems.FindAsync(id);
        if (item is null) return NotFound();
        Apply(item, dto);
        await db.SaveChangesAsync();
        return Ok(item);
    }

    [HttpDelete("media/{id:int}")]
    public async Task<IActionResult> DeleteMedia(int id)
    {
        var item = await db.MediaItems.FindAsync(id);
        if (item is null) return NotFound();
        db.MediaItems.Remove(item);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static void Apply(MediaItem item, MediaUpsertDto dto)
    {
        item.Type = dto.Type;
        item.Url = dto.Url.Trim();
        item.ExternalUrl = dto.ExternalUrl?.Trim();
        item.Title = dto.Title?.Trim();
        item.TitleEn = dto.TitleEn?.Trim();
        item.Description = dto.Description?.Trim();
        item.DescriptionEn = dto.DescriptionEn?.Trim();
        item.SortOrder = dto.SortOrder;
    }

    // ======================= Состав =======================

    [HttpGet("band")]
    public async Task<IActionResult> GetBand() => Ok(await db.BandMembers.OrderBy(m => m.SortOrder).ToListAsync());

    [HttpPost("band")]
    public async Task<IActionResult> CreateMember([FromBody] BandMemberUpsertDto dto)
    {
        var member = new BandMember();
        Apply(member, dto);
        db.BandMembers.Add(member);
        await db.SaveChangesAsync();
        return Ok(member);
    }

    [HttpPut("band/{id:int}")]
    public async Task<IActionResult> UpdateMember(int id, [FromBody] BandMemberUpsertDto dto)
    {
        var member = await db.BandMembers.FindAsync(id);
        if (member is null) return NotFound();
        Apply(member, dto);
        await db.SaveChangesAsync();
        return Ok(member);
    }

    [HttpDelete("band/{id:int}")]
    public async Task<IActionResult> DeleteMember(int id)
    {
        var member = await db.BandMembers.FindAsync(id);
        if (member is null) return NotFound();
        db.BandMembers.Remove(member);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static void Apply(BandMember member, BandMemberUpsertDto dto)
    {
        member.Name = dto.Name.Trim();
        member.NameEn = dto.NameEn?.Trim();
        member.Role = dto.Role.Trim();
        member.RoleEn = dto.RoleEn?.Trim();
        member.Bio = dto.Bio?.Trim();
        member.BioEn = dto.BioEn?.Trim();
        member.PhotoUrl = dto.PhotoUrl?.Trim();
        member.SortOrder = dto.SortOrder;
    }

    // ======================= Настройки сайта =======================

    [HttpGet("settings")]
    public async Task<IActionResult> GetSettings()
    {
        var settings = await db.SiteSettings.ToDictionaryAsync(s => s.Key, s => s.ValueJson);
        var description = settings.TryGetValue("description", out var d)
            ? JsonSerializer.Deserialize<LocalizedHtml>(d, JsonOptions) ?? new LocalizedHtml()
            : new LocalizedHtml();
        var contacts = settings.TryGetValue("contacts", out var c)
            ? JsonSerializer.Deserialize<ContactsDto>(c, JsonOptions) ?? new ContactsDto()
            : new ContactsDto();
        return Ok(new SiteContentDto { Description = description, Contacts = contacts });
    }

    [HttpPut("settings")]
    public async Task<IActionResult> UpdateSettings([FromBody] SiteContentDto dto)
    {
        await UpsertSetting("description", dto.Description);
        await UpsertSetting("contacts", dto.Contacts);
        await db.SaveChangesAsync();
        return Ok(dto);
    }

    private async Task UpsertSetting(string key, object value)
    {
        var json = JsonSerializer.Serialize(value, JsonOptions);
        var existing = await db.SiteSettings.FirstOrDefaultAsync(s => s.Key == key);
        if (existing is null)
        {
            db.SiteSettings.Add(new SiteSetting { Key = key, ValueJson = json, UpdatedAt = DateTime.UtcNow });
        }
        else
        {
            existing.ValueJson = json;
            existing.UpdatedAt = DateTime.UtcNow;
        }
    }

    // ======================= Общее =======================

    private async Task<IActionResult> FindOrNotFound<TEntity>(DbSet<TEntity> set, int id) where TEntity : class
    {
        var entity = await set.FindAsync(id);
        return entity is null ? NotFound() : Ok(entity);
    }
}
