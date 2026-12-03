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
    public class PatientController : ControllerBase
    {
        private readonly IPatientRepository _patientRepo;
        private readonly IAuditLogRepository _auditLogRepo;
        private readonly INotificationService _notifSvc;
        private readonly string _connectionString;

        public PatientController(
            IPatientRepository patientRepo,
            IAuditLogRepository auditLogRepo,
            INotificationService notifSvc,
            IConfiguration configuration)
        {
            _patientRepo = patientRepo;
            _auditLogRepo = auditLogRepo;
            _notifSvc = notifSvc;
            _connectionString = configuration.GetConnectionString("con")!;
        }

        // ── GET /api/patient ────────────────────────────────────────────
        [HttpGet]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse,Pharmacist,Accountant,LabTechnician")]
        public async Task<IActionResult> GetAll()
        {
            using var connection = new SqlConnection(_connectionString);
            var patients = await connection.QueryAsync(
                "sp_GetAllPatients",
                commandType: CommandType.StoredProcedure);
            return Ok(patients);
        }

        // ── GET /api/patient/{id} ───────────────────────────────────────
        [HttpGet("{id}")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse,Patient,User")]
        public async Task<IActionResult> GetById(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            var patient = await connection.QueryFirstOrDefaultAsync(
                "sp_GetPatientById",
                new { PatientId = id },
                commandType: CommandType.StoredProcedure);

            if (patient == null)
                return NotFound(new { Message = "Patient not found." });

            return Ok(patient);
        }

        // ── GET /api/patient/search?term=xxx ────────────────────────────
        [HttpGet("search")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse,Patient,User")]
        public async Task<IActionResult> Search([FromQuery] string term)
        {
            if (string.IsNullOrWhiteSpace(term))
                return BadRequest(new { Message = "Search term is required." });

            using var connection = new SqlConnection(_connectionString);
            var patients = await connection.QueryAsync(
                "sp_SearchPatients",
                new { SearchTerm = term },
                commandType: CommandType.StoredProcedure);
            return Ok(patients);
        }

        // ── GET /api/patient/recent ─────────────────────────────────────
        [HttpGet("recent")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetRecent([FromQuery] int count = 20)
        {
            using var connection = new SqlConnection(_connectionString);
            var patients = await connection.QueryAsync(
                "sp_GetRecentPatients",
                new { Count = count },
                commandType: CommandType.StoredProcedure);
            return Ok(patients);
        }

        // ── GET /api/patient/{id}/appointments ──────────────────────────
        [HttpGet("{id}/appointments")]
        public async Task<IActionResult> GetAppointments(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            var appointments = await connection.QueryAsync(
                "sp_GetAppointmentsByPatient",
                new { PatientId = id },
                commandType: CommandType.StoredProcedure);
            return Ok(appointments);
        }

        // ── GET /api/patient/{id}/medical-records ───────────────────────
        [HttpGet("{id}/medical-records")]
        [Authorize(Roles = "Admin,Doctor,Nurse")]
        public async Task<IActionResult> GetMedicalRecords(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            var records = await connection.QueryAsync(
                "sp_GetMedicalRecordsByPatient",
                new { PatientId = id },
                commandType: CommandType.StoredProcedure);
            return Ok(records);
        }

        // ── POST /api/patient ───────────────────────────────────────────
        [HttpPost]
        [Authorize(Roles = "Admin,Receptionist,Doctor,Patient,User")]
        public async Task<IActionResult> Create([FromBody] CreatePatientDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            // Check duplicates
            if (!string.IsNullOrEmpty(dto.NIDNumber))
            {
                var existingNid = await _patientRepo.GetByNIDAsync(dto.NIDNumber);
                if (existingNid != null)
                    return BadRequest(new { Message = "A patient with this NID already exists." });
            }

            var normalizedPhone = LabController.NormalizeBdMobile(dto.PhoneNumber);
            if (!string.IsNullOrEmpty(normalizedPhone))
            {
                dto.PhoneNumber = normalizedPhone;
            }

            var existingPhone = await _patientRepo.GetByPhoneAsync(dto.PhoneNumber);
            if (existingPhone != null)
                return BadRequest(new { Message = "A patient with this phone number already exists." });

            var currentUserId = GetCurrentUserId();
            var resolvedUserId = dto.UserId;
            if (!resolvedUserId.HasValue && currentUserId.HasValue)
            {
                bool isNonStaffUser = !User.IsInRole("Admin") && !User.IsInRole("Doctor") &&
                                      !User.IsInRole("Receptionist") && !User.IsInRole("Nurse");
                if (isNonStaffUser)
                {
                    var existingForUser = await _patientRepo.GetByUserIdAsync(currentUserId.Value);
                    if (existingForUser == null)
                    {
                        resolvedUserId = currentUserId.Value;
                    }
                }
            }

            var patient = new Patient
            {
                UserId = resolvedUserId,
                PatientCode = dto.PatientCode,
                FirstName = dto.FirstName,
                LastName = dto.LastName,
                FirstNameBangla = dto.FirstNameBangla,
                LastNameBangla = dto.LastNameBangla,
                DateOfBirth = dto.DateOfBirth,
                Gender = dto.Gender,
                BloodGroup = dto.BloodGroup,
                NIDNumber = dto.NIDNumber,
                BirthCertificateNumber = dto.BirthCertificateNumber,
                Religion = dto.Religion,
                MaritalStatus = dto.MaritalStatus,
                Occupation = dto.Occupation,
                PhoneNumber = dto.PhoneNumber,
                AlternatePhoneNumber = dto.AlternatePhoneNumber,
                Email = dto.Email,
                PresentDivision = dto.PresentDivision,
                PresentDistrict = dto.PresentDistrict,
                PresentUpazila = dto.PresentUpazila,
                PresentAddressLine = dto.PresentAddressLine,
                PermanentDivision = dto.PermanentDivision,
                PermanentDistrict = dto.PermanentDistrict,
                PermanentUpazila = dto.PermanentUpazila,
                PermanentAddressLine = dto.PermanentAddressLine,
                GuardianName = dto.GuardianName,
                GuardianRelation = dto.GuardianRelation,
                GuardianPhone = dto.GuardianPhone,
                EmergencyContactName = dto.EmergencyContactName,
                EmergencyContactRelation = dto.EmergencyContactRelation,
                EmergencyContactPhone = dto.EmergencyContactPhone,
                Allergies = dto.Allergies,
                ChronicConditions = dto.ChronicConditions,
                RegisteredAt = DateTime.Now
            };

            await _patientRepo.AddAsync(patient);
            await _patientRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Create", "Patient", patient.PatientId.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            // Notify admins that a new patient has been registered
            try
            {
                var fullName = $"{patient.FirstName} {patient.LastName}";
                await _notifSvc.OnPatientRegisteredAsync(patient.PatientId, fullName);
            }
            catch { /* notification failure is non-fatal */ }

            return CreatedAtAction(nameof(GetById), new { id = patient.PatientId },
                new { patient.PatientId, patient.PatientCode, Message = "Patient registered successfully." });
        }

        // ── PUT /api/patient/{id} ───────────────────────────────────────
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Receptionist")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdatePatientDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var patient = await _patientRepo.GetByIdAsync(id);
            if (patient == null)
                return NotFound(new { Message = "Patient not found." });

            patient.FirstName = dto.FirstName;
            patient.LastName = dto.LastName;
            patient.FirstNameBangla = dto.FirstNameBangla;
            patient.LastNameBangla = dto.LastNameBangla;
            patient.DateOfBirth = dto.DateOfBirth;
            patient.Gender = dto.Gender;
            patient.BloodGroup = dto.BloodGroup;
            patient.Religion = dto.Religion;
            patient.MaritalStatus = dto.MaritalStatus;
            patient.Occupation = dto.Occupation;
            patient.PhoneNumber = dto.PhoneNumber;
            patient.AlternatePhoneNumber = dto.AlternatePhoneNumber;
            patient.Email = dto.Email;
            patient.PresentDivision = dto.PresentDivision;
            patient.PresentDistrict = dto.PresentDistrict;
            patient.PresentUpazila = dto.PresentUpazila;
            patient.PresentAddressLine = dto.PresentAddressLine;
            patient.PermanentDivision = dto.PermanentDivision;
            patient.PermanentDistrict = dto.PermanentDistrict;
            patient.PermanentUpazila = dto.PermanentUpazila;
            patient.PermanentAddressLine = dto.PermanentAddressLine;
            patient.GuardianName = dto.GuardianName;
            patient.GuardianRelation = dto.GuardianRelation;
            patient.GuardianPhone = dto.GuardianPhone;
            patient.EmergencyContactName = dto.EmergencyContactName;
            patient.EmergencyContactRelation = dto.EmergencyContactRelation;
            patient.EmergencyContactPhone = dto.EmergencyContactPhone;
            patient.Allergies = dto.Allergies;
            patient.ChronicConditions = dto.ChronicConditions;

            _patientRepo.Update(patient);
            await _patientRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Update", "Patient", id.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { Message = "Patient updated successfully." });
        }

        // ── DELETE /api/patient/{id} ────────────────────────────────────
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var patient = await _patientRepo.GetByIdAsync(id);
            if (patient == null)
                return NotFound(new { Message = "Patient not found." });

            patient.IsDeleted = true;
            patient.DeletedAt = DateTime.Now;
            patient.IsActive = false;
            _patientRepo.Update(patient);
            await _patientRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Delete", "Patient", id.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { Message = "Patient deleted successfully." });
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
