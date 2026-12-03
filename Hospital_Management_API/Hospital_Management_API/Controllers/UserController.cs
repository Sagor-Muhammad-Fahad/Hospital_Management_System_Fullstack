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
    [Authorize]
    public class UserController : ControllerBase
    {
        private readonly IUserRepository _userRepo;
        private readonly IAuditLogRepository _auditLogRepo;
        private readonly ApplicationDbContext _context;

        public UserController(
            IUserRepository userRepo,
            IAuditLogRepository auditLogRepo,
            ApplicationDbContext context)
        {
            _userRepo = userRepo;
            _auditLogRepo = auditLogRepo;
            _context = context;
        }

        // ── GET /api/user ───────────────────────────────────────────────
        [HttpGet]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAll()
        {
            // Include roles so we can return them in the response
            var users = await _context.Users
                .Where(u => !u.IsDeleted)
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .OrderBy(u => u.UserName)
                .ToListAsync();

            return Ok(users.Select(u => new
            {
                UserId      = u.Id,
                UserName    = u.UserName,
                FullName    = u.UserName,          // Identity has no FullName; use UserName
                Email       = u.Email,
                PhoneNumber = u.PhoneNumber,
                IsActive    = u.IsActive,
                CreatedAt   = u.CreatedAt,
                LastLogin   = u.LastLoginAt,
                Roles       = u.UserRoles.Select(ur => ur.Role?.Name).Where(r => r != null).ToList()
            }));
        }

        // ── GET /api/user/{id} ──────────────────────────────────────────
        [HttpGet("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetById(int id)
        {
            var user = await _userRepo.GetUserWithRolesAsync(id);
            if (user == null)
                return NotFound(new { Message = "User not found." });

            return Ok(new
            {
                user.Id,
                user.UserName,
                user.Email,
                user.PhoneNumber,
                user.IsActive,
                user.CreatedAt,
                Roles = user.UserRoles?.Select(ur => new
                {
                    ur.RoleId,
                    RoleName = ur.Role?.Name
                })
            });
        }

        // ── GET /api/user/role/{roleName} ───────────────────────────────
        [HttpGet("role/{roleName}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetByRole(string roleName)
        {
            var users = await _userRepo.GetUsersByRoleAsync(roleName);
            return Ok(users.Select(u => new
            {
                u.Id,
                u.UserName,
                u.Email,
                u.PhoneNumber,
                u.IsActive,
                Roles = u.UserRoles?.Select(ur => ur.Role?.Name)
            }));
        }

        // ── GET /api/user/me ────────────────────────────────────────────
        [HttpGet("me")]
        [Authorize]
        public async Task<IActionResult> GetCurrentUser()
        {
            var userId = GetCurrentUserId();
            if (userId == null)
                return Unauthorized(new { Message = "User not authenticated." });

            var user = await _userRepo.GetUserWithRolesAsync(userId.Value);
            if (user == null)
                return NotFound(new { Message = "User not found." });

            return Ok(new
            {
                user.Id,
                user.UserName,
                user.Email,
                user.PhoneNumber,
                user.IsActive,
                Roles = user.UserRoles?.Select(ur => ur.Role?.Name)
            });
        }

        // ── PUT /api/user/{id}/status  (frontend calls this) ────────────
        [HttpPut("{id}/status")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> SetStatus(int id, [FromBody] SetStatusDto dto)
        {
            var user = await _userRepo.GetByIdAsync(id);
            if (user == null)
                return NotFound(new { Message = "User not found." });

            user.IsActive = dto.IsActive;
            _userRepo.Update(user);
            await _userRepo.SaveChangesAsync();

            var currentUserId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(currentUserId, dto.IsActive ? "Activate" : "Deactivate",
                "User", id.ToString(), newValues: $"IsActive:{dto.IsActive}", ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { user.IsActive, Message = $"User {(user.IsActive ? "activated" : "deactivated")} successfully." });
        }

        // ── PUT /api/user/{id}/toggle-active  (legacy) ──────────────────
        [HttpPut("{id}/toggle-active")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ToggleActive(int id)
        {
            var user = await _userRepo.GetByIdAsync(id);
            if (user == null)
                return NotFound(new { Message = "User not found." });

            user.IsActive = !user.IsActive;
            _userRepo.Update(user);
            await _userRepo.SaveChangesAsync();

            var currentUserId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(currentUserId, "ToggleActive", "User", id.ToString(),
                newValues: $"IsActive:{user.IsActive}", ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { user.IsActive, Message = $"User {(user.IsActive ? "activated" : "deactivated")} successfully." });
        }

        // ═════════════════════════════════════════════════════════════════
        //  ROLE MANAGEMENT
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/user/roles ─────────────────────────────────────────
        [HttpGet("roles")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllRoles()
        {
            var roles = await _userRepo.GetAllRolesAsync();
            return Ok(roles.Select(r => new { r.Id, r.Name, r.Description }));
        }

        // ── POST /api/user/{userId}/roles  (name-based, frontend calls this) ─
        [HttpPost("{userId}/roles")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> AssignRoleByName(int userId, [FromBody] AssignRoleDto dto)
        {
            var user = await _userRepo.GetByIdAsync(userId);
            if (user == null)
                return NotFound(new { Message = "User not found." });

            var role = await _userRepo.GetRoleByNameAsync(dto.RoleName);
            if (role == null)
                return NotFound(new { Message = $"Role '{dto.RoleName}' not found." });

            await _userRepo.AssignRoleAsync(userId, role.Id);
            await _userRepo.SaveChangesAsync();

            var currentUserId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(currentUserId, "AssignRole", "User", userId.ToString(),
                newValues: $"Role:{dto.RoleName}", ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { Message = "Role assigned successfully." });
        }

        // ── DELETE /api/user/{userId}/roles/{roleName}  (name-based, frontend calls this) ─
        [HttpDelete("{userId}/roles/{roleName}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> RemoveRoleByName(int userId, string roleName)
        {
            var user = await _userRepo.GetByIdAsync(userId);
            if (user == null)
                return NotFound(new { Message = "User not found." });

            var role = await _userRepo.GetRoleByNameAsync(roleName);
            if (role == null)
                return NotFound(new { Message = $"Role '{roleName}' not found." });

            await _userRepo.RemoveRoleAsync(userId, role.Id);
            await _userRepo.SaveChangesAsync();

            var currentUserId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(currentUserId, "RemoveRole", "User", userId.ToString(),
                newValues: $"Role:{roleName}", ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { Message = "Role removed successfully." });
        }

        // ── DELETE /api/user/{id} ───────────────────────────────────────
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var user = await _userRepo.GetByIdAsync(id);
            if (user == null)
                return NotFound(new { Message = "User not found." });

            // Soft delete & free unique indexes
            user.IsDeleted = true;
            user.DeletedAt = DateTime.Now;
            user.IsActive = false;
            var suffix = $"_del_{user.Id}";
            if (!string.IsNullOrEmpty(user.Email) && !user.Email.StartsWith("del_"))
            {
                user.Email = $"del_{user.Id}_{user.Email}";
                user.NormalizedEmail = user.Email.ToUpperInvariant();
            }
            if (!string.IsNullOrEmpty(user.UserName) && !user.UserName.EndsWith(suffix))
            {
                var newName = $"{user.UserName}{suffix}";
                user.UserName = newName.Length > 50 ? newName[..50] : newName;
                user.NormalizedUserName = user.UserName.ToUpperInvariant();
            }
            if (!string.IsNullOrEmpty(user.PhoneNumber) && !user.PhoneNumber.StartsWith("DEL-"))
            {
                user.PhoneNumber = $"DEL-{user.Id}";
            }
            _userRepo.Update(user);
            await _userRepo.SaveChangesAsync();

            var currentUserId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(currentUserId, "Delete", "User", id.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { Message = "User deleted successfully." });
        }

        // ── Helpers ─────────────────────────────────────────────────────
        private int? GetCurrentUserId()
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return claim != null ? int.Parse(claim) : null;
        }

        private string? GetClientIp() => HttpContext.Connection.RemoteIpAddress?.ToString();
    }

    // ── Request DTOs ─────────────────────────────────────────────────────
    public class SetStatusDto
    {
        public bool IsActive { get; set; }
    }

    public class AssignRoleDto
    {
        public string RoleName { get; set; } = string.Empty;
    }
}
