using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReflectionVector.Api.Data;
using ReflectionVector.Api.Models;

namespace ReflectionVector.Api.Controllers;

/// <summary>Публичное API сайта: данные для страниц (афиша, релизы, новости, медиа, группа, настройки).</summary>
[ApiController]
[Route("api/v1/site")]
[AllowAnonymous]
public sealed class PublicSiteController(AppDbContext db) : ControllerBase
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    [HttpGet("concerts")]
    public async Task<IActionResult> GetConcerts()
    {
        var items = await db.Concerts
            .OrderByDescending(c => c.StartsAt)
            .Select(c => new
            {
                c.Id, c.StartsAt, c.Venue, c.VenueEn, c.City, c.CityEn,
                c.TicketUrl, c.Description, c.DescriptionEn, c.Status
            })
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("releases")]
    public async Task<IActionResult> GetReleases()
    {
        var items = await db.Releases
            .Include(r => r.Tracks)
            .OrderByDescending(r => r.ReleaseDate)
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("news")]
    public async Task<IActionResult> GetNews()
    {
        var items = await db.NewsPosts
            .Where(n => n.IsPublished)
            .OrderByDescending(n => n.PublishedAt)
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("media")]
    public async Task<IActionResult> GetMedia()
    {
        var items = await db.MediaItems.OrderBy(m => m.SortOrder).ToListAsync();
        return Ok(items);
    }

    [HttpGet("band")]
    public async Task<IActionResult> GetBand()
    {
        var items = await db.BandMembers.OrderBy(m => m.SortOrder).ToListAsync();
        return Ok(items);
    }

    /// <summary>Общие настройки: описание группы и контакты.</summary>
    [HttpGet("settings")]
    public async Task<IActionResult> GetSettings()
    {
        var settings = await db.SiteSettings.ToDictionaryAsync(s => s.Key, s => s.ValueJson);
        object? description = null;
        if (settings.TryGetValue("description", out var descriptionJson))
        {
            description = JsonSerializer.Deserialize<LocalizedHtml>(descriptionJson, JsonOptions);
        }
        ContactsDto? contacts = null;
        if (settings.TryGetValue("contacts", out var contactsJson))
        {
            contacts = JsonSerializer.Deserialize<ContactsDto>(contactsJson, JsonOptions);
        }
        return Ok(new { description, contacts });
    }
}
