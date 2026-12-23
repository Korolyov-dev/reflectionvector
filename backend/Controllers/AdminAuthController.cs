using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReflectionVector.Api.Data;
using ReflectionVector.Api.Dtos;
using ReflectionVector.Api.Services;

namespace ReflectionVector.Api.Controllers;

[ApiController]
[Route("api/v1/admin")]
public sealed class AdminAuthController(AppDbContext db) : ControllerBase
{
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] AdminLoginDto dto)
    {
        var user = await db.AdminUsers.FirstOrDefaultAsync(u => u.UserName == dto.UserName);
        if (user is null || !AdminAuthService.VerifyPassword(dto.Password, user.PasswordHash))
        {
            // Не раскрываем, что именно неверно (логин или пароль).
            return Unauthorized(new { error = "Неверный логин или пароль." });
        }

        var claims = new[]
        {
            new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.Name, user.UserName),
            new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.Role, "Admin")
        };
        var identity = new System.Security.Claims.ClaimsIdentity(claims, "Cookies");
        await HttpContext.SignInAsync("ReflectionVectorAdmin", new System.Security.Claims.ClaimsPrincipal(identity));
        return Ok(new { ok = true });
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync("ReflectionVectorAdmin");
        return Ok(new { ok = true });
    }

    [HttpGet("me")]
    [Authorize(Policy = "AdminOnly")]
    public IActionResult Me() => Ok(new { isAdmin = true, userName = User.Identity?.Name });

    /// <summary>Смена пароля текущего администратора (требует текущий пароль).</summary>
    [HttpPost("change-password")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto dto)
    {
        var userName = User.Identity?.Name;
        var user = await db.AdminUsers.FirstOrDefaultAsync(u => u.UserName == userName);
        if (user is null) return Unauthorized();

        if (!AdminAuthService.VerifyPassword(dto.CurrentPassword, user.PasswordHash))
            return BadRequest(new { error = "Неверный текущий пароль." });

        user.PasswordHash = AdminAuthService.HashPassword(dto.NewPassword);
        await db.SaveChangesAsync();
        return Ok(new { ok = true });
    }
}
