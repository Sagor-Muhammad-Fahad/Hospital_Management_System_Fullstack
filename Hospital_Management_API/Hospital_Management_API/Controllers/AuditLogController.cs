using System.Security.Claims;
using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HMS.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class AuditLogController : ControllerBase
    {
        private readonly IAuditLogRepository _auditLogRepo;
        private readonly ApplicationDbContext _context;

        public AuditLogController(
            IAuditLogRepository auditLogRepo,
            ApplicationDbContext context)
        {
            _auditLogRepo = auditLogRepo;
            _context = context;
        }

        // ── GET /api/auditlog ───────────────────────────────────────────
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] int? userId = null,
            [FromQuery] string? entityName = null,
            [FromQuery] string? action = null,
            [FromQuery] DateTime? from = null,
            [FromQuery] DateTime? to = null)
        {
            var query = _context.AuditLogs
                .Include(l => l.User)
                .AsQueryable();

            if (userId.HasValue)
                query = query.Where(l => l.UserId == userId.Value);
            if (!string.IsNullOrWhiteSpace(entityName))
                query = query.Where(l => l.EntityName.Contains(entityName));
            if (!string.IsNullOrWhiteSpace(action))
                query = query.Where(l => l.Action.Contains(action));
            if (from.HasValue)
                query = query.Where(l => l.Timestamp >= from.Value);
            if (to.HasValue)
                query = query.Where(l => l.Timestamp <= to.Value);

            var logs = await query
                .OrderByDescending(l => l.Timestamp)
                .Take(500)
                .Select(l => new
                {
                    LogId      = l.AuditLogId,
                    UserId     = l.UserId,
                    UserName   = l.User != null ? l.User.UserName : null,
                    Action     = l.Action,
                    EntityName = l.EntityName,
                    EntityId   = l.EntityId,
                    OldValues  = l.OldValues,
                    NewValues  = l.NewValues,
                    IpAddress  = l.IPAddress,
                    UserAgent  = l.UserAgent,
                    CreatedAt  = l.Timestamp
                })
                .ToListAsync();

            return Ok(logs);
        }

        // ── GET /api/auditlog/user/{userId} ─────────────────────────────
        [HttpGet("user/{userId}")]
        public async Task<IActionResult> GetByUser(int userId)
        {
            var logs = await _auditLogRepo.GetByUserAsync(userId);
            return Ok(logs.Select(l => new
            {
                LogId      = l.AuditLogId,
                l.UserId,
                l.Action,
                EntityName = l.EntityName,
                EntityId   = l.EntityId,
                IpAddress  = l.IPAddress,
                CreatedAt  = l.Timestamp
            }));
        }

        // ── GET /api/auditlog/entity/{entityName} ───────────────────────
        [HttpGet("entity/{entityName}")]
        public async Task<IActionResult> GetByEntity(string entityName, [FromQuery] string? entityId = null)
        {
            var logs = await _auditLogRepo.GetByEntityAsync(entityName, entityId);
            return Ok(logs);
        }

        // ── GET /api/auditlog/action/{action} ──────────────────────────
        [HttpGet("action/{action}")]
        public async Task<IActionResult> GetByAction(string action)
        {
            var logs = await _auditLogRepo.GetByActionAsync(action);
            return Ok(logs);
        }

        // ── GET /api/auditlog/daterange ─────────────────────────────────
        [HttpGet("daterange")]
        public async Task<IActionResult> GetByDateRange([FromQuery] DateTime from, [FromQuery] DateTime to)
        {
            var logs = await _auditLogRepo.GetByDateRangeAsync(from, to);
            return Ok(logs);
        }
    }
}
