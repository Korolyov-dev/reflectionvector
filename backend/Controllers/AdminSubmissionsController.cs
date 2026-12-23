using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReflectionVector.Api.Data;
using ReflectionVector.Api.Dtos;
using ReflectionVector.Api.Models;

namespace ReflectionVector.Api.Controllers;

/// <summary>Админка: списки и статусы заказов и обращений. Доступ — только для администратора.</summary>
[ApiController]
[Route("api/v1/admin")]
[Authorize(Policy = "AdminOnly")]
public sealed class AdminSubmissionsController(AppDbContext db) : ControllerBase
{
    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders()
    {
        var orders = await db.OrderRequests.OrderByDescending(o => o.CreatedAt).ToListAsync();
        return Ok(orders);
    }

    [HttpPatch("orders/{id:int}/status")]
    public async Task<IActionResult> SetOrderStatus(int id, [FromBody] UpdateStatusDto dto)
    {
        if (!Enum.TryParse<OrderStatus>(dto.Status, true, out var status))
            return BadRequest(new { error = $"Неизвестный статус. Допустимые: {string.Join(", ", Enum.GetNames<OrderStatus>())}." });

        var order = await db.OrderRequests.FindAsync(id);
        if (order is null) return NotFound();
        order.Status = status;
        await db.SaveChangesAsync();
        return Ok(order);
    }

    [HttpDelete("orders/{id:int}")]
    public async Task<IActionResult> DeleteOrder(int id)
    {
        var order = await db.OrderRequests.FindAsync(id);
        if (order is null) return NotFound();
        db.OrderRequests.Remove(order);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("messages")]
    public async Task<IActionResult> GetMessages()
    {
        var messages = await db.Messages.OrderByDescending(m => m.CreatedAt).ToListAsync();
        return Ok(messages);
    }

    [HttpPatch("messages/{id:int}/status")]
    public async Task<IActionResult> SetMessageStatus(int id, [FromBody] UpdateStatusDto dto)
    {
        if (!Enum.TryParse<MessageStatus>(dto.Status, true, out var status))
            return BadRequest(new { error = $"Неизвестный статус. Допустимые: {string.Join(", ", Enum.GetNames<MessageStatus>())}." });

        var message = await db.Messages.FindAsync(id);
        if (message is null) return NotFound();
        message.Status = status;
        await db.SaveChangesAsync();
        return Ok(message);
    }

    [HttpDelete("messages/{id:int}")]
    public async Task<IActionResult> DeleteMessage(int id)
    {
        var message = await db.Messages.FindAsync(id);
        if (message is null) return NotFound();
        db.Messages.Remove(message);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
