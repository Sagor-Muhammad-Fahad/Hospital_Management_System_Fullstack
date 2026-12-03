using System.Data;
using System.Security.Claims;
using Dapper;
using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Hospital_Management_API.Models.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace HMS.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class NotificationController : ControllerBase
    {
        private readonly INotificationRepository _notificationRepo;
        private readonly string _connectionString;

        public NotificationController(
            INotificationRepository notificationRepo,
            IConfiguration configuration)
        {
            _notificationRepo = notificationRepo;
            _connectionString = configuration.GetConnectionString("con")!;
        }

        // ── GET /api/notification ─────────────────────────────────────────
        // Returns current user's notifications. Supports ?unreadOnly=true
        [HttpGet]
        public async Task<IActionResult> GetMyNotifications([FromQuery] bool unreadOnly = false)
        {
            var userId = GetCurrentUserId();
            if (userId == null)
                return Unauthorized(new { Message = "User not authenticated." });

            using var connection = new SqlConnection(_connectionString);
            var notifications = await connection.QueryAsync(
                "sp_GetUserNotifications",
                new { UserId = userId.Value, UnreadOnly = unreadOnly ? 1 : 0 },
                commandType: CommandType.StoredProcedure);

            return Ok(notifications);
        }

        // ── GET /api/notification/unread-count ───────────────────────────
        [HttpGet("unread-count")]
        public async Task<IActionResult> GetUnreadCount()
        {
            var userId = GetCurrentUserId();
            if (userId == null)
                return Unauthorized(new { Message = "User not authenticated." });

            var count = await _notificationRepo.GetUnreadCountAsync(userId.Value);
            return Ok(new { UnreadCount = count });
        }

        // ── GET /api/notification/user/{userId}  (Admin only) ────────────
        [HttpGet("user/{userId}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetByUser(int userId, [FromQuery] bool unreadOnly = false)
        {
            using var connection = new SqlConnection(_connectionString);
            var notifications = await connection.QueryAsync(
                "sp_GetUserNotifications",
                new { UserId = userId, UnreadOnly = unreadOnly ? 1 : 0 },
                commandType: CommandType.StoredProcedure);

            return Ok(notifications);
        }

        // ── PUT /api/notification/{id}/read ──────────────────────────────
        [HttpPut("{id}/read")]
        public async Task<IActionResult> MarkAsRead(int id)
        {
            var userId = GetCurrentUserId();
            if (userId == null)
                return Unauthorized(new { Message = "User not authenticated." });

            // Security: verify ownership before marking
            var notification = await _notificationRepo.GetByIdAsync(id);
            if (notification == null)
                return NotFound(new { Message = "Notification not found." });

            if (notification.UserId != userId.Value && !User.IsInRole("Admin"))
                return Forbid();

            // Use ExecuteAsync — sp_MarkNotificationsRead returns a result set (@@ROWCOUNT),
            // NOT a scalar, so ExecuteScalarAsync always returned 0 (the bug).
            using var connection = new SqlConnection(_connectionString);
            await connection.ExecuteAsync(
                "sp_MarkNotificationsRead",
                new { UserId = userId.Value, NotificationId = id },
                commandType: CommandType.StoredProcedure);

            return Ok(new { Message = "Notification marked as read." });
        }

        // ── PUT /api/notification/read-all ───────────────────────────────
        [HttpPut("read-all")]
        public async Task<IActionResult> MarkAllAsRead()
        {
            var userId = GetCurrentUserId();
            if (userId == null)
                return Unauthorized(new { Message = "User not authenticated." });

            // Use ExecuteAsync — sp returns a result set, not a scalar
            using var connection = new SqlConnection(_connectionString);
            await connection.ExecuteAsync(
                "sp_MarkNotificationsRead",
                new { UserId = userId.Value, NotificationId = (int?)null },
                commandType: CommandType.StoredProcedure);

            return Ok(new { Message = "All notifications marked as read." });
        }

        // ── POST /api/notification ──────────────────────────────────────
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Create([FromBody] CreateNotificationDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var notification = new Notification
            {
                UserId = dto.UserId,
                Title = dto.Title,
                Message = dto.Message,
                MessageBangla = dto.MessageBangla,
                Type = dto.Type,
                Channel = dto.Channel,
                ReferenceType = dto.ReferenceType,
                ReferenceId = dto.ReferenceId,
                SentAt = DateTime.Now,
                CreatedAt = DateTime.Now
            };

            await _notificationRepo.AddAsync(notification);
            await _notificationRepo.SaveChangesAsync();

            return Ok(new { notification.NotificationId, Message = "Notification sent successfully." });
        }

        // ── POST /api/notification/bulk ─────────────────────────────────
        [HttpPost("bulk")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> CreateBulk([FromBody] CreateBulkNotificationDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var notifications = dto.UserIds.Select(uid => new Notification
            {
                UserId = uid,
                Title = dto.Title,
                Message = dto.Message,
                MessageBangla = dto.MessageBangla,
                Type = dto.Type,
                Channel = dto.Channel,
                ReferenceType = dto.ReferenceType,
                ReferenceId = dto.ReferenceId,
                SentAt = DateTime.Now,
                CreatedAt = DateTime.Now
            });

            await _notificationRepo.AddRangeAsync(notifications);
            await _notificationRepo.SaveChangesAsync();

            return Ok(new { Count = dto.UserIds.Count, Message = "Bulk notifications sent successfully." });
        }

        // ── DELETE /api/notification/{id} ───────────────────────────────
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var notification = await _notificationRepo.GetByIdAsync(id);
            if (notification == null)
                return NotFound(new { Message = "Notification not found." });

            // Verify ownership
            var userId = GetCurrentUserId();
            if (notification.UserId != userId && !User.IsInRole("Admin"))
                return Forbid();

            _notificationRepo.Remove(notification);
            await _notificationRepo.SaveChangesAsync();

            return Ok(new { Message = "Notification deleted successfully." });
        }

        // ── Helpers ─────────────────────────────────────────────────────
        private int? GetCurrentUserId()
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return claim != null ? int.Parse(claim) : null;
        }
    }
}
