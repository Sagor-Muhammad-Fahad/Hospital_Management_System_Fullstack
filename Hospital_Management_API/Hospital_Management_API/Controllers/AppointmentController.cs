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
    public class AppointmentController : ControllerBase
    {
        private readonly IAppointmentRepository _appointmentRepo;
        private readonly IAuditLogRepository _auditLogRepo;
        private readonly INotificationService _notifSvc;
        private readonly string _connectionString;

        public AppointmentController(
            IAppointmentRepository appointmentRepo,
            IAuditLogRepository auditLogRepo,
            INotificationService notifSvc,
            IConfiguration configuration)
        {
            _appointmentRepo = appointmentRepo;
            _auditLogRepo = auditLogRepo;
            _notifSvc = notifSvc;
            _connectionString = configuration.GetConnectionString("con")!;
        }

        // ── GET /api/appointment ────────────────────────────────────────
        [HttpGet]
        [Authorize(Roles = "Admin,Receptionist,Doctor,Nurse,Pharmacist,LabTechnician,Accountant,Patient,User")]
        public async Task<IActionResult> GetAll()
        {
            using var connection = new SqlConnection(_connectionString);
            if (!User.IsInRole("Admin") && !User.IsInRole("Receptionist") && !User.IsInRole("Doctor") && !User.IsInRole("Nurse"))
            {
                var userId = GetCurrentUserId();
                var patientId = userId.HasValue
                    ? await connection.QueryFirstOrDefaultAsync<int?>("SELECT TOP 1 PatientId FROM Patients WHERE UserId = @UserId AND IsDeleted = 0", new { UserId = userId.Value })
                    : null;
                if (patientId.HasValue)
                {
                    var ownAppointments = await connection.QueryAsync(
                        "sp_GetAppointmentsByPatient",
                        new { PatientId = patientId.Value },
                        commandType: CommandType.StoredProcedure);
                    return Ok(ownAppointments);
                }
            }

            var appointments = await connection.QueryAsync(
                "sp_GetAllAppointments",
                commandType: CommandType.StoredProcedure);
            return Ok(appointments);
        }

        // ── GET /api/appointment/{id} ───────────────────────────────────
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            var appointment = await connection.QueryFirstOrDefaultAsync(
                "sp_GetAppointmentById",
                new { AppointmentId = id },
                commandType: CommandType.StoredProcedure);

            if (appointment == null)
                return NotFound(new { Message = "Appointment not found." });

            return Ok(appointment);
        }

        // ── GET /api/appointment/today ──────────────────────────────────
        [HttpGet("today")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetTodays()
        {
            using var connection = new SqlConnection(_connectionString);
            var appointments = await connection.QueryAsync(
                "sp_GetTodaysAppointments",
                commandType: CommandType.StoredProcedure);
            return Ok(appointments);
        }

        // ── GET /api/appointment/doctor/{doctorId}?date=2026-01-01 ─────
        [HttpGet("doctor/{doctorId}")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetByDoctor(int doctorId, [FromQuery] DateTime? date)
        {
            using var connection = new SqlConnection(_connectionString);
            var appointments = await connection.QueryAsync(
                "sp_GetAppointmentsByDoctor",
                new { DoctorId = doctorId, Date = date },
                commandType: CommandType.StoredProcedure);
            return Ok(appointments);
        }

        // ── GET /api/appointment/patient/{patientId} ────────────────────
        [HttpGet("patient/{patientId}")]
        public async Task<IActionResult> GetByPatient(int patientId)
        {
            using var connection = new SqlConnection(_connectionString);
            var appointments = await connection.QueryAsync(
                "sp_GetAppointmentsByPatient",
                new { PatientId = patientId },
                commandType: CommandType.StoredProcedure);
            return Ok(appointments);
        }

        // ── GET /api/appointment/status/{status} ────────────────────────
        [HttpGet("status/{status}")]
        [Authorize(Roles = "Admin,Receptionist")]
        public async Task<IActionResult> GetByStatus(AppointmentStatus status)
        {
            var appointments = await _appointmentRepo.GetByStatusAsync(status);
            return Ok(appointments);
        }

        // ── POST /api/appointment ───────────────────────────────────────
        [HttpPost]
        [Authorize(Roles = "Admin,Receptionist,Doctor,Patient,User")]
        public async Task<IActionResult> Create([FromBody] CreateAppointmentDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var appointment = new Appointment
            {
                AppointmentCode = dto.AppointmentCode,
                PatientId = dto.PatientId,
                DoctorId = dto.DoctorId,
                DepartmentId = dto.DepartmentId,
                ScheduleId = dto.ScheduleId,
                AppointmentDate = dto.AppointmentDate,
                AppointmentTime = dto.AppointmentTime,
                Status = AppointmentStatus.Pending,
                AppointmentType = dto.AppointmentType,
                ReasonForVisit = dto.ReasonForVisit,
                ConsultationFee = dto.ConsultationFee,
                BookedByUserId = GetCurrentUserId(),
                Notes = dto.Notes,
                BookedAt = DateTime.Now
            };

            await _appointmentRepo.AddAsync(appointment);
            await _appointmentRepo.SaveChangesAsync();

            // Auto-generate token
            if (dto.GenerateToken)
            {
                var tokenNumber = await _appointmentRepo.GetNextTokenNumberAsync(
                    dto.DoctorId, dto.AppointmentDate);

                var token = new AppointmentToken
                {
                    AppointmentId = appointment.AppointmentId,
                    TokenNumber = tokenNumber,
                    TokenDate = dto.AppointmentDate,
                    DoctorId = dto.DoctorId,
                    IssuedAt = DateTime.Now,
                    Status = TokenStatus.Waiting
                };

                await _appointmentRepo.AddTokenAsync(token);
                await _appointmentRepo.SaveChangesAsync();
            }

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Create", "Appointment", appointment.AppointmentId.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            // Fire notifications (fire-and-forget; failure must not block the booking response)
            try { await _notifSvc.OnAppointmentCreatedAsync(appointment.AppointmentId); }
            catch { /* notification failure is non-fatal */ }

            return CreatedAtAction(nameof(GetById), new { id = appointment.AppointmentId },
                new { appointment.AppointmentId, appointment.AppointmentCode, Message = "Appointment created successfully." });
        }

        // ── PUT /api/appointment/{id}/status ────────────────────────────
        [HttpPut("{id}/status")]
        [Authorize(Roles = "Admin,Receptionist,Doctor")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateAppointmentStatusDto dto)
        {
            var appointment = await _appointmentRepo.GetByIdAsync(id);
            if (appointment == null)
                return NotFound(new { Message = "Appointment not found." });

            appointment.Status = dto.Status;
            if (dto.Status == AppointmentStatus.Cancelled)
                appointment.CancelledReason = dto.CancelledReason;

            _appointmentRepo.Update(appointment);
            await _appointmentRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "UpdateStatus", "Appointment", id.ToString(),
                newValues: dto.Status.ToString(), ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            // Notify patient + doctor of status change
            try { await _notifSvc.OnAppointmentStatusChangedAsync(id, dto.Status.ToString()); }
            catch { /* notification failure is non-fatal */ }

            return Ok(new { Message = $"Appointment status updated to {dto.Status}." });
        }

        // ── PUT /api/appointment/{id} ───────────────────────────────────
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Receptionist")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateAppointmentDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var appointment = await _appointmentRepo.GetByIdAsync(id);
            if (appointment == null)
                return NotFound(new { Message = "Appointment not found." });

            appointment.AppointmentDate = dto.AppointmentDate;
            appointment.AppointmentTime = dto.AppointmentTime;
            appointment.AppointmentType = dto.AppointmentType;
            appointment.ReasonForVisit = dto.ReasonForVisit;
            appointment.ConsultationFee = dto.ConsultationFee;
            appointment.Notes = dto.Notes;
            appointment.IsPaid = dto.IsPaid;

            _appointmentRepo.Update(appointment);
            await _appointmentRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Update", "Appointment", id.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { Message = "Appointment updated successfully." });
        }

        // ── Token Management ────────────────────────────────────────────

        // ── POST /api/appointment/{id}/token ────────────────────────────
        [HttpPost("{id}/token")]
        [Authorize(Roles = "Admin,Receptionist")]
        public async Task<IActionResult> GenerateToken(int id)
        {
            var appointment = await _appointmentRepo.GetByIdAsync(id);
            if (appointment == null)
                return NotFound(new { Message = "Appointment not found." });

            // Check if token already exists
            var existingToken = await _appointmentRepo.GetTokenByAppointmentAsync(id);
            if (existingToken != null)
                return BadRequest(new { Message = "Token already exists for this appointment.", existingToken.TokenNumber });

            var tokenNumber = await _appointmentRepo.GetNextTokenNumberAsync(
                appointment.DoctorId, appointment.AppointmentDate);

            var token = new AppointmentToken
            {
                AppointmentId = id,
                TokenNumber = tokenNumber,
                TokenDate = appointment.AppointmentDate,
                DoctorId = appointment.DoctorId,
                IssuedAt = DateTime.Now,
                Status = TokenStatus.Waiting
            };

            await _appointmentRepo.AddTokenAsync(token);
            await _appointmentRepo.SaveChangesAsync();

            return Ok(new { token.TokenId, token.TokenNumber, Message = "Token generated successfully." });
        }

        // ── PUT /api/appointment/token/{tokenId}/status ─────────────────
        [HttpPut("token/{tokenId}/status")]
        [Authorize(Roles = "Admin,Receptionist,Doctor")]
        public async Task<IActionResult> UpdateTokenStatus(int tokenId, [FromBody] UpdateTokenStatusDto dto)
        {
            using var connection = new SqlConnection(_connectionString);
            var tokenData = await connection.QueryFirstOrDefaultAsync<AppointmentToken>(
                "SELECT * FROM AppointmentTokens WHERE TokenId = @TokenId",
                new { TokenId = tokenId });

            if (tokenData == null)
                return NotFound(new { Message = "Token not found." });

            tokenData.Status = dto.Status;
            if (dto.Status == TokenStatus.Called)
                tokenData.CalledAt = DateTime.Now;

            _appointmentRepo.UpdateToken(tokenData);
            await _appointmentRepo.SaveChangesAsync();

            return Ok(new { Message = $"Token status updated to {dto.Status}." });
        }

        // ── GET /api/appointment/tokens/doctor/{doctorId}?date=xxx ──────
        [HttpGet("tokens/doctor/{doctorId}")]
        [Authorize(Roles = "Admin,Receptionist,Doctor")]
        public async Task<IActionResult> GetTokensByDoctor(int doctorId, [FromQuery] DateTime? date)
        {
            var targetDate = date ?? DateTime.Today;
            var tokens = await _appointmentRepo.GetTokensByDoctorAndDateAsync(doctorId, targetDate);
            return Ok(tokens);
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
