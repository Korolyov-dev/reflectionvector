using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using ReflectionVector.Api.Models;

namespace ReflectionVector.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<AdminUser> AdminUsers => Set<AdminUser>();
    public DbSet<Concert> Concerts => Set<Concert>();
    public DbSet<Release> Releases => Set<Release>();
    public DbSet<Track> Tracks => Set<Track>();
    public DbSet<NewsPost> NewsPosts => Set<NewsPost>();
    public DbSet<MediaItem> MediaItems => Set<MediaItem>();
    public DbSet<BandMember> BandMembers => Set<BandMember>();
    public DbSet<SiteSetting> SiteSettings => Set<SiteSetting>();
    public DbSet<OrderRequest> OrderRequests => Set<OrderRequest>();
    public DbSet<Message> Messages => Set<Message>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<AdminUser>(b =>
        {
            b.HasIndex(u => u.UserName).IsUnique();
            b.Property(u => u.UserName).HasMaxLength(256).IsRequired();
            b.Property(u => u.PasswordHash).IsRequired();
        });

        modelBuilder.Entity<Concert>(b =>
        {
            b.Property(x => x.Venue).HasMaxLength(200).IsRequired();
            b.Property(x => x.City).HasMaxLength(100).IsRequired();
            b.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            b.HasIndex(x => x.StartsAt);
        });

        modelBuilder.Entity<Release>(b =>
        {
            b.Property(x => x.Title).HasMaxLength(200).IsRequired();
            b.Property(x => x.Links)
                .HasColumnType("TEXT")
                .HasConversion(new ValueConverter<List<LinkDto>, string>(
                    v => JsonSerializer.Serialize(v, JsonSerializerOptions.Default),
                    v => JsonSerializer.Deserialize<List<LinkDto>>(v, JsonSerializerOptions.Default) ?? new List<LinkDto>()))
                .Metadata.SetValueComparer(new ValueComparer<List<LinkDto>>(
                    (a, b) => JsonSerializer.Serialize(a, JsonSerializerOptions.Default) == JsonSerializer.Serialize(b, JsonSerializerOptions.Default),
                    v => JsonSerializer.Serialize(v, JsonSerializerOptions.Default).GetHashCode(),
                    v => new List<LinkDto>(v)));
            b.HasMany(x => x.Tracks).WithOne(t => t.Release).HasForeignKey(t => t.ReleaseId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Track>(b =>
        {
            b.Property(x => x.Title).HasMaxLength(200).IsRequired();
            b.Property(x => x.AudioUrl).IsRequired();
        });

        modelBuilder.Entity<NewsPost>(b =>
        {
            b.Property(x => x.Title).HasMaxLength(300).IsRequired();
            b.Property(x => x.Body).IsRequired();
            b.HasIndex(x => x.PublishedAt);
        });

        modelBuilder.Entity<MediaItem>(b =>
        {
            b.Property(x => x.Url).IsRequired();
            b.Property(x => x.Type).HasConversion<string>().HasMaxLength(10);
        });

        modelBuilder.Entity<BandMember>(b =>
        {
            b.Property(x => x.Name).HasMaxLength(200).IsRequired();
            b.Property(x => x.Role).HasMaxLength(200).IsRequired();
        });

        modelBuilder.Entity<SiteSetting>(b =>
        {
            b.HasIndex(x => x.Key).IsUnique();
            b.Property(x => x.Key).HasMaxLength(100).IsRequired();
            b.Property(x => x.ValueJson).IsRequired();
        });

        modelBuilder.Entity<OrderRequest>(b =>
        {
            b.Property(x => x.Name).HasMaxLength(200).IsRequired();
            b.Property(x => x.Phone).HasMaxLength(50).IsRequired();
            b.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            b.HasIndex(x => x.CreatedAt);
        });

        modelBuilder.Entity<Message>(b =>
        {
            b.Property(x => x.Name).HasMaxLength(200).IsRequired();
            b.Property(x => x.Contact).HasMaxLength(300).IsRequired();
            b.Property(x => x.Body).HasMaxLength(5000).IsRequired();
            b.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            b.HasIndex(x => x.CreatedAt);
        });
    }
}
