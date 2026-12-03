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
    public class DepartmentController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IDepartmentRepository _departmentRepo;
        private readonly IAuditLogRepository _auditLogRepo;
        private readonly string _connectionString;

        public DepartmentController(
            ApplicationDbContext context,
            IDepartmentRepository departmentRepo,
            IAuditLogRepository auditLogRepo,
            IConfiguration configuration)
        {
            _context = context;
            _departmentRepo = departmentRepo;
            _auditLogRepo = auditLogRepo;
            _connectionString = configuration.GetConnectionString("con")!;
        }

        // ── GET /api/department ─────────────────────────────────────────
        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll()
        {
            using var connection = new SqlConnection(_connectionString);
            const string sql = @"
                SELECT d.DepartmentId, d.DepartmentName, d.Description, d.FloorNumber,
                       d.HeadDoctorId,
                       CONCAT(hd.FirstName, ' ', hd.LastName) AS HeadDoctorName,
                       (SELECT COUNT(1) FROM Doctors doc WHERE doc.DepartmentId = d.DepartmentId AND doc.IsDeleted = 0) AS DoctorCount,
                       d.IsActive, d.IsDeleted, d.DeletedAt, d.CreatedAt
                FROM Departments d
                LEFT JOIN Doctors hd ON d.HeadDoctorId = hd.DoctorId AND hd.IsDeleted = 0
                WHERE d.IsDeleted = 0
                ORDER BY d.DepartmentName;";

            var departments = await connection.QueryAsync(sql);
            return Ok(departments);
        }

        // ── GET /api/department/{id} ────────────────────────────────────
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetById(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            const string sql = @"
                SELECT d.DepartmentId, d.DepartmentName, d.Description, d.FloorNumber,
                       d.HeadDoctorId,
                       CONCAT(hd.FirstName, ' ', hd.LastName) AS HeadDoctorName,
                       (SELECT COUNT(1) FROM Doctors doc WHERE doc.DepartmentId = d.DepartmentId AND doc.IsDeleted = 0) AS DoctorCount,
                       d.IsActive, d.IsDeleted, d.DeletedAt, d.CreatedAt
                FROM Departments d
                LEFT JOIN Doctors hd ON d.HeadDoctorId = hd.DoctorId AND hd.IsDeleted = 0
                WHERE d.DepartmentId = @DepartmentId AND d.IsDeleted = 0;";

            var department = await connection.QueryFirstOrDefaultAsync(sql, new { DepartmentId = id });

            if (department == null)
                return NotFound(new { Message = "Department not found." });

            return Ok(department);
        }

        // ── GET /api/department/{id}/doctors ─────────────────────────────
        [HttpGet("{id}/doctors")]
        [AllowAnonymous]
        public async Task<IActionResult> GetWithDoctors(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            using var multi = await connection.QueryMultipleAsync(
                "sp_GetDepartmentWithDoctors",
                new { DepartmentId = id },
                commandType: CommandType.StoredProcedure);

            var department = await multi.ReadFirstOrDefaultAsync();
            if (department == null)
                return NotFound(new { Message = "Department not found." });

            var doctors = await multi.ReadAsync();
            return Ok(new { Department = department, Doctors = doctors });
        }

        // ── POST /api/department ────────────────────────────────────────
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Create([FromBody] CreateDepartmentDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            // Check duplicate name
            var existing = await _departmentRepo.GetByNameAsync(dto.DepartmentName);
            if (existing != null)
                return BadRequest(new { Message = "Department name already exists." });

            using var connection = new SqlConnection(_connectionString);
            var result = await connection.QueryFirstAsync<int>(
                "sp_CreateDepartment",
                new { dto.DepartmentName, dto.Description, dto.FloorNumber },
                commandType: CommandType.StoredProcedure);

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Create", "Department", result.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return CreatedAtAction(nameof(GetById), new { id = result },
                new { DepartmentId = result, Message = "Department created successfully." });
        }

        // ── PUT /api/department/{id} ────────────────────────────────────
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateDepartmentDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            using var connection = new SqlConnection(_connectionString);
            var rowsAffected = await connection.ExecuteScalarAsync<int>(
                "sp_UpdateDepartment",
                new
                {
                    DepartmentId = id,
                    dto.DepartmentName,
                    dto.Description,
                    dto.FloorNumber,
                    dto.HeadDoctorId,
                    dto.IsActive
                },
                commandType: CommandType.StoredProcedure);

            if (rowsAffected == 0)
                return NotFound(new { Message = "Department not found." });

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Update", "Department", id.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { Message = "Department updated successfully." });
        }

        // ── DELETE /api/department/{id} ─────────────────────────────────
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            var rowsAffected = await connection.ExecuteScalarAsync<int>(
                "sp_DeleteDepartment",
                new { DepartmentId = id },
                commandType: CommandType.StoredProcedure);

            if (rowsAffected == 0)
                return NotFound(new { Message = "Department not found." });

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Delete", "Department", id.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { Message = "Department deleted successfully." });
        }

        // ── Helpers ─────────────────────────────────────────────────────
        private int? GetCurrentUserId()
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return claim != null ? int.Parse(claim) : null;
        }

        private string? GetClientIp() => HttpContext.Connection.RemoteIpAddress?.ToString();
    }


 
}
