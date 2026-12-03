using System.Data;
using System.Security.Claims;
using Dapper;
using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Hospital_Management_API.Models.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace HMS.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class DoctorController : ControllerBase
    {
        private readonly IDoctorRepository _doctorRepo;
        private readonly IAuditLogRepository _auditLogRepo;
        private readonly ApplicationDbContext _context;
        private readonly UserManager<User> _userManager;
        private readonly string _connectionString;

        public DoctorController(
            IDoctorRepository doctorRepo,
            IAuditLogRepository auditLogRepo,
            ApplicationDbContext context,
            UserManager<User> userManager,
            IConfiguration configuration)
        {
            _doctorRepo = doctorRepo;
            _auditLogRepo = auditLogRepo;
            _context = context;
            _userManager = userManager;
            _connectionString = configuration.GetConnectionString("con")!;
        }

        // ── GET /api/doctor ─────────────────────────────────────────────
        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll()
        {
            using var connection = new SqlConnection(_connectionString);
            var doctors = await connection.QueryAsync(
                "sp_GetAllDoctors",
                commandType: CommandType.StoredProcedure);
            return Ok(doctors);
        }

        // ── GET /api/doctor/{id} ────────────────────────────────────────
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetById(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            var doctor = await connection.QueryFirstOrDefaultAsync(
                "sp_GetDoctorById",
                new { DoctorId = id },
                commandType: CommandType.StoredProcedure);

            if (doctor == null)
                return NotFound(new { Message = "Doctor not found." });

            return Ok(doctor);
        }

        // ── GET /api/doctor/search?term=xxx ─────────────────────────────
        [HttpGet("search")]
        [AllowAnonymous]
        public async Task<IActionResult> Search([FromQuery] string term)
        {
            if (string.IsNullOrWhiteSpace(term))
                return BadRequest(new { Message = "Search term is required." });

            using var connection = new SqlConnection(_connectionString);
            var doctors = await connection.QueryAsync(
                "sp_SearchDoctors",
                new { SearchTerm = term },
                commandType: CommandType.StoredProcedure);
            return Ok(doctors);
        }

        // ── GET /api/doctor/department/{departmentId} ───────────────────
        [HttpGet("department/{departmentId}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetByDepartment(int departmentId)
        {
            using var connection = new SqlConnection(_connectionString);
            var doctors = await connection.QueryAsync(
                "sp_GetDoctorsByDepartment",
                new { DepartmentId = departmentId },
                commandType: CommandType.StoredProcedure);
            return Ok(doctors);
        }

        // ── GET /api/doctor/available ───────────────────────────────────
        [HttpGet("available")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAvailable()
        {
            using var connection = new SqlConnection(_connectionString);
            var doctors = await connection.QueryAsync(
                "sp_GetAvailableDoctors",
                commandType: CommandType.StoredProcedure);
            return Ok(doctors);
        }

        // ── GET /api/doctor/{id}/schedules ──────────────────────────────
        [HttpGet("{id}/schedules")]
        [AllowAnonymous]
        public async Task<IActionResult> GetSchedules(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            var schedules = await connection.QueryAsync(
                "sp_GetDoctorSchedules",
                new { DoctorId = id },
                commandType: CommandType.StoredProcedure);
            return Ok(schedules);
        }

        // ── GET /api/doctor/available-users ─────────────────────────────
        [HttpGet("available-users")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAvailableDoctorUsers([FromQuery] int? currentDoctorId)
        {
            var doctorUsers = await _userManager.GetUsersInRoleAsync("Doctor");

            var linkedUserIds = await _context.Doctors
                .Where(d => !d.IsDeleted && d.UserId != null && (currentDoctorId == null || d.DoctorId != currentDoctorId))
                .Select(d => d.UserId!.Value)
                .ToListAsync();

            var available = doctorUsers
                .Where(u => !u.IsDeleted && u.IsActive && !linkedUserIds.Contains(u.Id))
                .OrderBy(u => u.UserName)
                .Select(u => new
                {
                    UserId = u.Id,
                    UserName = u.UserName,
                    Email = u.Email,
                    PhoneNumber = u.PhoneNumber
                });

            return Ok(available);
        }

        // ── POST /api/doctor ────────────────────────────────────────────
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Create([FromBody] CreateDoctorDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            // Check duplicate BMDC
            var existingBmdc = await _doctorRepo.GetByBMDCAsync(dto.BMDCRegistrationNumber);
            if (existingBmdc != null)
                return BadRequest(new { Message = "BMDC registration number already exists." });

            int? resolvedUserId = null;
            if (dto.UserId.HasValue && dto.UserId.Value > 0)
            {
                var targetUser = await _userManager.FindByIdAsync(dto.UserId.Value.ToString());
                if (targetUser == null)
                    return BadRequest(new { Message = "The selected user account does not exist." });

                var isAlreadyLinked = await _context.Doctors.AnyAsync(d => !d.IsDeleted && d.UserId == dto.UserId.Value);
                if (isAlreadyLinked)
                    return BadRequest(new { Message = "This user account is already linked to another doctor profile." });

                resolvedUserId = dto.UserId.Value;
            }

            var doctor = new Doctor
            {
                UserId = resolvedUserId,
                DoctorCode = dto.DoctorCode,
                FirstName = dto.FirstName,
                LastName = dto.LastName,
                FirstNameBangla = dto.FirstNameBangla,
                LastNameBangla = dto.LastNameBangla,
                Gender = dto.Gender,
                BMDCRegistrationNumber = dto.BMDCRegistrationNumber,
                Designation = dto.Designation,
                Qualification = dto.Qualification,
                DepartmentId = dto.DepartmentId,
                Specialization = dto.Specialization,
                YearsOfExperience = dto.YearsOfExperience,
                GovtHospitalAffiliation = dto.GovtHospitalAffiliation,
                ConsultationFee = dto.ConsultationFee,
                FollowUpFee = dto.FollowUpFee,
                PhoneNumber = dto.PhoneNumber,
                Email = dto.Email,
                JoiningDate = dto.JoiningDate,
                Bio = dto.Bio,
                ProfileImageUrl = NormalizeProfileImageUrl(dto.ProfileImageUrl, dto.Gender),
                CreatedAt = DateTime.Now
            };

            await _doctorRepo.AddAsync(doctor);
            await _doctorRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Create", "Doctor", doctor.DoctorId.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return CreatedAtAction(nameof(GetById), new { id = doctor.DoctorId },
                new { doctor.DoctorId, doctor.ProfileImageUrl, Message = "Doctor created successfully." });
        }

        // ── PUT /api/doctor/{id} ────────────────────────────────────────
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateDoctorDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var doctor = await _doctorRepo.GetByIdAsync(id);
            if (doctor == null)
                return NotFound(new { Message = "Doctor not found." });

            if (dto.UserId.HasValue && dto.UserId.Value > 0)
            {
                var targetUser = await _userManager.FindByIdAsync(dto.UserId.Value.ToString());
                if (targetUser == null)
                    return BadRequest(new { Message = "The selected user account does not exist." });

                var isAlreadyLinked = await _context.Doctors.AnyAsync(d => !d.IsDeleted && d.UserId == dto.UserId.Value && d.DoctorId != id);
                if (isAlreadyLinked)
                    return BadRequest(new { Message = "This user account is already linked to another doctor profile." });

                doctor.UserId = dto.UserId.Value;
            }
            else
            {
                doctor.UserId = null;
            }

            doctor.FirstName = dto.FirstName;
            doctor.LastName = dto.LastName;
            doctor.FirstNameBangla = dto.FirstNameBangla;
            doctor.LastNameBangla = dto.LastNameBangla;
            if (dto.Gender.HasValue)
                doctor.Gender = dto.Gender.Value;
            doctor.Designation = dto.Designation;
            doctor.Qualification = dto.Qualification;
            doctor.DepartmentId = dto.DepartmentId;
            doctor.Specialization = dto.Specialization;
            doctor.YearsOfExperience = dto.YearsOfExperience;
            doctor.GovtHospitalAffiliation = dto.GovtHospitalAffiliation;
            doctor.ConsultationFee = dto.ConsultationFee;
            doctor.FollowUpFee = dto.FollowUpFee;
            doctor.PhoneNumber = dto.PhoneNumber;
            doctor.Email = dto.Email;
            if (dto.JoiningDate.HasValue)
                doctor.JoiningDate = dto.JoiningDate.Value;
            doctor.IsAvailable = dto.IsAvailable;
            doctor.Bio = dto.Bio;
            if (!string.IsNullOrWhiteSpace(dto.ProfileImageUrl))
                doctor.ProfileImageUrl = NormalizeProfileImageUrl(dto.ProfileImageUrl, doctor.Gender);

            _doctorRepo.Update(doctor);
            await _doctorRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Update", "Doctor", id.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { doctor.DoctorId, doctor.ProfileImageUrl, Message = "Doctor updated successfully." });
        }

        // ── DELETE /api/doctor/{id} ─────────────────────────────────────
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var doctor = await _doctorRepo.GetByIdAsync(id);
            if (doctor == null)
                return NotFound(new { Message = "Doctor not found." });

            // Soft delete
            doctor.IsDeleted = true;
            doctor.DeletedAt = DateTime.Now;
            doctor.IsActive = false;
            _doctorRepo.Update(doctor);
            await _doctorRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Delete", "Doctor", id.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { Message = "Doctor deleted successfully." });
        }

        // ── POST /api/doctor/{id}/schedule ──────────────────────────────
        [HttpPost("{id}/schedule")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> AddSchedule(int id, [FromBody] CreateScheduleDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var doctor = await _doctorRepo.GetByIdAsync(id);
            if (doctor == null)
                return NotFound(new { Message = "Doctor not found." });

            var schedule = new DoctorSchedule
            {
                DoctorId = id,
                DayOfWeek = dto.DayOfWeek,
                StartTime = dto.StartTime,
                EndTime = dto.EndTime,
                RoomId = dto.RoomId,
                MaxAppointments = dto.MaxAppointments,
                SlotDurationMinutes = dto.SlotDurationMinutes,
                EffectiveFrom = dto.EffectiveFrom,
                EffectiveTo = dto.EffectiveTo,
                IsActive = true
            };

            await _doctorRepo.AddScheduleAsync(schedule);
            await _doctorRepo.SaveChangesAsync();

            return CreatedAtAction(nameof(GetSchedules), new { id },
                new { schedule.ScheduleId, Message = "Schedule created successfully." });
        }

        // ── PUT /api/doctor/schedule/{scheduleId} ───────────────────────
        [HttpPut("schedule/{scheduleId}")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> UpdateSchedule(int scheduleId, [FromBody] UpdateScheduleDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var schedule = await _doctorRepo.GetScheduleByIdAsync(scheduleId);
            if (schedule == null)
                return NotFound(new { Message = "Schedule not found." });

            schedule.DayOfWeek = dto.DayOfWeek;
            schedule.StartTime = dto.StartTime;
            schedule.EndTime = dto.EndTime;
            schedule.RoomId = dto.RoomId;
            schedule.MaxAppointments = dto.MaxAppointments;
            schedule.SlotDurationMinutes = dto.SlotDurationMinutes;
            schedule.EffectiveFrom = dto.EffectiveFrom;
            schedule.EffectiveTo = dto.EffectiveTo;
            schedule.IsActive = dto.IsActive;

            _doctorRepo.UpdateSchedule(schedule);
            await _doctorRepo.SaveChangesAsync();

            return Ok(new { Message = "Schedule updated successfully." });
        }

        // ── DELETE /api/doctor/schedule/{scheduleId} ────────────────────
        [HttpDelete("schedule/{scheduleId}")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> DeleteSchedule(int scheduleId)
        {
            var schedule = await _doctorRepo.GetScheduleByIdAsync(scheduleId);
            if (schedule == null)
                return NotFound(new { Message = "Schedule not found." });

            _doctorRepo.RemoveSchedule(schedule);
            await _doctorRepo.SaveChangesAsync();

            return Ok(new { Message = "Schedule deleted successfully." });
        }

        // ── Helpers ─────────────────────────────────────────────────────
        private static string NormalizeProfileImageUrl(string? url, Gender gender)
        {
            var fallback = gender == Gender.Female
                ? "/images/doctor-female-nolook.svg"
                : "/images/doctor-male-nolook.svg";

            if (string.IsNullOrWhiteSpace(url))
                return fallback;

            var trimmed = url.Trim();

            if (trimmed.Contains("doctor-male-nolook.svg", StringComparison.OrdinalIgnoreCase) ||
                trimmed.Contains("doctor-female-nolook.svg", StringComparison.OrdinalIgnoreCase))
            {
                return fallback;
            }

            // Strip query-string cache busters before persisting to DB
            var qIdx = trimmed.IndexOf('?');
            if (qIdx > 0)
                trimmed = trimmed[..qIdx];

            // If a full local server URL was passed, extract the relative "/images/profiles/..." or "/uploads/..." path
            if (Uri.TryCreate(trimmed, UriKind.Absolute, out var absUri) &&
                (absUri.AbsolutePath.StartsWith("/images/profiles/", StringComparison.OrdinalIgnoreCase) ||
                 absUri.AbsolutePath.StartsWith("/uploads/", StringComparison.OrdinalIgnoreCase)))
            {
                return absUri.AbsolutePath;
            }

            if (trimmed.StartsWith("images/profiles/", StringComparison.OrdinalIgnoreCase) ||
                trimmed.StartsWith("uploads/", StringComparison.OrdinalIgnoreCase))
            {
                return "/" + trimmed;
            }

            return trimmed;
        }

        private int? GetCurrentUserId()
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return claim != null ? int.Parse(claim) : null;
        }

        private string? GetClientIp() => HttpContext.Connection.RemoteIpAddress?.ToString();
    }

   
   
}
