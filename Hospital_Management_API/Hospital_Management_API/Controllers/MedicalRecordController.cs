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
    public class MedicalRecordController : ControllerBase
    {
        private readonly IMedicalRecordRepository _recordRepo;
        private readonly IAuditLogRepository _auditLogRepo;
        private readonly string _connectionString;

        public MedicalRecordController(
            IMedicalRecordRepository recordRepo,
            IAuditLogRepository auditLogRepo,
            IConfiguration configuration)
        {
            _recordRepo = recordRepo;
            _auditLogRepo = auditLogRepo;
            _connectionString = configuration.GetConnectionString("con")!;
        }

        // ── GET /api/medicalrecord ──────────────────────────────────────
        [HttpGet]
        [Authorize(Roles = "Admin,Doctor,Nurse,Pharmacist")]
        public async Task<IActionResult> GetAll()
        {
            var records = await _recordRepo.GetAllAsync();
            return Ok(records);
        }

        // ── GET /api/medicalrecord/{id} ─────────────────────────────────
        [HttpGet("{id}")]
        [Authorize(Roles = "Admin,Doctor,Nurse,Pharmacist,Patient,User")]
        public async Task<IActionResult> GetById(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            using var multi = await connection.QueryMultipleAsync(
                "sp_GetMedicalRecordById",
                new { RecordId = id },
                commandType: CommandType.StoredProcedure);

            var record = await multi.ReadFirstOrDefaultAsync();
            if (record == null)
                return NotFound(new { Message = "Medical record not found." });

            var diagnoses = await multi.ReadAsync();
            var prescriptions = await multi.ReadAsync();

            return Ok(new { Record = record, Diagnoses = diagnoses, Prescriptions = prescriptions });
        }

        // ── GET /api/medicalrecord/patient/{patientId} ──────────────────
        [HttpGet("patient/{patientId}")]
        [Authorize(Roles = "Admin,Doctor,Nurse,Pharmacist,Patient,User")]
        public async Task<IActionResult> GetByPatient(int patientId)
        {
            using var connection = new SqlConnection(_connectionString);
            var records = await connection.QueryAsync(
                "sp_GetMedicalRecordsByPatient",
                new { PatientId = patientId },
                commandType: CommandType.StoredProcedure);
            return Ok(records);
        }

        // ── GET /api/medicalrecord/doctor/{doctorId} ────────────────────
        [HttpGet("doctor/{doctorId}")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> GetByDoctor(int doctorId)
        {
            var records = await _recordRepo.GetByDoctorAsync(doctorId);
            return Ok(records);
        }

        // ── GET /api/medicalrecord/daterange ────────────────────────────
        [HttpGet("daterange")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> GetByDateRange([FromQuery] DateTime from, [FromQuery] DateTime to)
        {
            var records = await _recordRepo.GetByDateRangeAsync(from, to);
            return Ok(records);
        }

        // ── POST /api/medicalrecord ─────────────────────────────────────
        [HttpPost]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> Create([FromBody] CreateMedicalRecordDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var record = new MedicalRecord
            {
                PatientId = dto.PatientId,
                DoctorId = dto.DoctorId,
                AppointmentId = dto.AppointmentId,
                VisitDate = dto.VisitDate ?? DateTime.Now,
                ChiefComplaint = dto.ChiefComplaint,
                HistoryOfPresentIllness = dto.HistoryOfPresentIllness,
                HeightCm = dto.HeightCm,
                WeightKg = dto.WeightKg,
                BloodPressure = dto.BloodPressure,
                TemperatureCelsius = dto.TemperatureCelsius,
                PulseRate = dto.PulseRate,
                RespiratoryRate = dto.RespiratoryRate,
                SpO2 = dto.SpO2,
                ClinicalNotes = dto.ClinicalNotes,
                FollowUpDate = dto.FollowUpDate,
                CreatedAt = DateTime.Now
            };

            await _recordRepo.AddAsync(record);
            await _recordRepo.SaveChangesAsync();

            // Add diagnoses if provided
            if (dto.Diagnoses?.Any() == true)
            {
                foreach (var dx in dto.Diagnoses)
                {
                    var diagnosis = new Diagnosis
                    {
                        MedicalRecordId = record.RecordId,
                        DiagnosisName = dx.DiagnosisName,
                        ICD10Code = dx.ICD10Code,
                        DiagnosisType = dx.DiagnosisType,
                        Notes = dx.Notes,
                        DiagnosedAt = DateTime.Now
                    };
                    await _recordRepo.AddDiagnosisAsync(diagnosis);
                }
                await _recordRepo.SaveChangesAsync();
            }

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Create", "MedicalRecord", record.RecordId.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return CreatedAtAction(nameof(GetById), new { id = record.RecordId },
                new { record.RecordId, Message = "Medical record created successfully." });
        }

        // ── PUT /api/medicalrecord/{id} ─────────────────────────────────
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateMedicalRecordDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var record = await _recordRepo.GetByIdAsync(id);
            if (record == null)
                return NotFound(new { Message = "Medical record not found." });

            record.ChiefComplaint = dto.ChiefComplaint;
            record.HistoryOfPresentIllness = dto.HistoryOfPresentIllness;
            record.HeightCm = dto.HeightCm;
            record.WeightKg = dto.WeightKg;
            record.BloodPressure = dto.BloodPressure;
            record.TemperatureCelsius = dto.TemperatureCelsius;
            record.PulseRate = dto.PulseRate;
            record.RespiratoryRate = dto.RespiratoryRate;
            record.SpO2 = dto.SpO2;
            record.ClinicalNotes = dto.ClinicalNotes;
            record.FollowUpDate = dto.FollowUpDate;

            _recordRepo.Update(record);
            await _recordRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Update", "MedicalRecord", id.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { Message = "Medical record updated successfully." });
        }

        // ═════════════════════════════════════════════════════════════════
        //  DIAGNOSES
        // ═════════════════════════════════════════════════════════════════

        // ── POST /api/medicalrecord/{recordId}/diagnosis ────────────────
        [HttpPost("{recordId}/diagnosis")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> AddDiagnosis(int recordId, [FromBody] CreateDiagnosisDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var record = await _recordRepo.GetByIdAsync(recordId);
            if (record == null)
                return NotFound(new { Message = "Medical record not found." });

            var diagnosis = new Diagnosis
            {
                MedicalRecordId = recordId,
                DiagnosisName = dto.DiagnosisName,
                ICD10Code = dto.ICD10Code,
                DiagnosisType = dto.DiagnosisType,
                Notes = dto.Notes,
                DiagnosedAt = DateTime.Now
            };

            await _recordRepo.AddDiagnosisAsync(diagnosis);
            await _recordRepo.SaveChangesAsync();

            return Ok(new { diagnosis.DiagnosisId, Message = "Diagnosis added successfully." });
        }

        // ── GET /api/medicalrecord/{recordId}/diagnoses ─────────────────
        [HttpGet("{recordId}/diagnoses")]
        [Authorize(Roles = "Admin,Doctor,Nurse")]
        public async Task<IActionResult> GetDiagnoses(int recordId)
        {
            var diagnoses = await _recordRepo.GetDiagnosesByRecordAsync(recordId);
            return Ok(diagnoses);
        }

        // ═════════════════════════════════════════════════════════════════
        //  PRESCRIPTIONS
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/medicalrecord/prescription/{id} ────────────────────
        [HttpGet("prescription/{id}")]
        [Authorize(Roles = "Admin,Doctor,Nurse,Pharmacist,Patient,User")]
        public async Task<IActionResult> GetPrescription(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            using var multi = await connection.QueryMultipleAsync(
                "sp_GetPrescriptionWithItems",
                new { PrescriptionId = id },
                commandType: CommandType.StoredProcedure);

            var prescription = await multi.ReadFirstOrDefaultAsync();
            if (prescription == null)
                return NotFound(new { Message = "Prescription not found." });

            var items = await multi.ReadAsync();
            return Ok(new { Prescription = prescription, Items = items });
        }

        // ── GET /api/medicalrecord/prescription/patient/{patientId} ─────
        [HttpGet("prescription/patient/{patientId}")]
        [Authorize(Roles = "Admin,Doctor,Nurse,Pharmacist,Patient,User")]
        public async Task<IActionResult> GetPrescriptionsByPatient(int patientId)
        {
            var prescriptions = await _recordRepo.GetPrescriptionsByPatientAsync(patientId);
            return Ok(prescriptions);
        }

        // ── GET /api/medicalrecord/prescription/undispensed ─────────────
        [HttpGet("prescription/undispensed")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> GetUndispensedPrescriptions()
        {
            var prescriptions = await _recordRepo.GetUndispensedPrescriptionsAsync();
            return Ok(prescriptions);
        }

        // ── POST /api/medicalrecord/{recordId}/prescription ─────────────
        [HttpPost("{recordId}/prescription")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> CreatePrescription(int recordId, [FromBody] CreatePrescriptionDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var record = await _recordRepo.GetByIdAsync(recordId);
            if (record == null)
                return NotFound(new { Message = "Medical record not found." });

            var prescription = new Prescription
            {
                PrescriptionCode = dto.PrescriptionCode,
                MedicalRecordId = recordId,
                PatientId = dto.PatientId,
                DoctorId = dto.DoctorId,
                PrescriptionDate = DateTime.Now,
                AdviceNotes = dto.AdviceNotes,
                FollowUpDate = dto.FollowUpDate,
                CreatedAt = DateTime.Now
            };

            await _recordRepo.AddPrescriptionAsync(prescription);
            await _recordRepo.SaveChangesAsync();

            // Add prescription items
            if (dto.Items?.Any() == true)
            {
                foreach (var item in dto.Items)
                {
                    var prescItem = new PrescriptionItem
                    {
                        PrescriptionId = prescription.PrescriptionId,
                        MedicineId = item.MedicineId,
                        DosageInstruction = item.DosageInstruction,
                        Frequency = item.Frequency,
                        Duration = item.Duration,
                        Quantity = item.Quantity,
                        Instructions = item.Instructions,
                        Route = item.Route
                    };
                    await _recordRepo.AddPrescriptionItemAsync(prescItem);
                }
                await _recordRepo.SaveChangesAsync();
            }

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Create", "Prescription", prescription.PrescriptionId.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { prescription.PrescriptionId, prescription.PrescriptionCode, Message = "Prescription created successfully." });
        }

        // ── PUT /api/medicalrecord/prescription/{id}/dispense ───────────
        [HttpPut("prescription/{id}/dispense")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> MarkDispensed(int id)
        {
            var prescription = await _recordRepo.GetPrescriptionByIdAsync(id);
            if (prescription == null)
                return NotFound(new { Message = "Prescription not found." });

            prescription.IsDispensed = true;
            _recordRepo.UpdatePrescription(prescription);
            await _recordRepo.SaveChangesAsync();

            return Ok(new { Message = "Prescription marked as dispensed." });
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
