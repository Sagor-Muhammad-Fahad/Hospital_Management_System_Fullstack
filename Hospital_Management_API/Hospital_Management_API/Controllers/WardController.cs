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
    public class WardController : ControllerBase
    {
        private readonly IWardRepository _wardRepo;
        private readonly IAuditLogRepository _auditLogRepo;
        private readonly string _connectionString;

        public WardController(
            IWardRepository wardRepo,
            IAuditLogRepository auditLogRepo,
            IConfiguration configuration)
        {
            _wardRepo = wardRepo;
            _auditLogRepo = auditLogRepo;
            _connectionString = configuration.GetConnectionString("con")!;
        }

        // ═════════════════════════════════════════════════════════════════
        //  ROOMS
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/ward/rooms ─────────────────────────────────────────
        [HttpGet("rooms")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetAllRooms()
        {
            using var connection = new SqlConnection(_connectionString);
            var rooms = await connection.QueryAsync(
                "sp_GetAllRooms",
                commandType: CommandType.StoredProcedure);
            return Ok(rooms);
        }

        // ── GET /api/ward/rooms/{id} ────────────────────────────────────
        [HttpGet("rooms/{id}")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetRoomById(int id)
        {
            var room = await _wardRepo.GetRoomWithBedsAsync(id);
            if (room == null)
                return NotFound(new { Message = "Room not found." });
            return Ok(room);
        }

        // ── GET /api/ward/rooms/type/{roomType} ─────────────────────────
        [HttpGet("rooms/type/{roomType}")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetRoomsByType(RoomType roomType)
        {
            var rooms = await _wardRepo.GetByTypeAsync(roomType);
            return Ok(rooms);
        }

        // ── GET /api/ward/rooms/department/{departmentId} ───────────────
        [HttpGet("rooms/department/{departmentId}")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetRoomsByDepartment(int departmentId)
        {
            var rooms = await _wardRepo.GetByDepartmentAsync(departmentId);
            return Ok(rooms);
        }

        // ── POST /api/ward/rooms ────────────────────────────────────────
        [HttpPost("rooms")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> CreateRoom([FromBody] CreateRoomDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var existing = await _wardRepo.GetByRoomNumberAsync(dto.RoomNumber);
            if (existing != null)
                return BadRequest(new { Message = "Room number already exists." });

            var room = new Room
            {
                RoomNumber = dto.RoomNumber,
                RoomType = dto.RoomType,
                FloorNumber = dto.FloorNumber,
                DepartmentId = dto.DepartmentId,
                Capacity = dto.Capacity,
                DailyChargeAmount = dto.DailyChargeAmount,
                IsActive = true
            };

            await _wardRepo.AddAsync(room);
            await _wardRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Create", "Room", room.RoomId.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return CreatedAtAction(nameof(GetRoomById), new { id = room.RoomId },
                new { room.RoomId, Message = "Room created successfully." });
        }

        // ── PUT /api/ward/rooms/{id} ────────────────────────────────────
        [HttpPut("rooms/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateRoom(int id, [FromBody] UpdateRoomDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var room = await _wardRepo.GetByIdAsync(id);
            if (room == null)
                return NotFound(new { Message = "Room not found." });

            room.RoomType = dto.RoomType;
            room.FloorNumber = dto.FloorNumber;
            room.DepartmentId = dto.DepartmentId;
            room.Capacity = dto.Capacity;
            room.DailyChargeAmount = dto.DailyChargeAmount;
            room.IsActive = dto.IsActive;

            _wardRepo.Update(room);
            await _wardRepo.SaveChangesAsync();

            return Ok(new { Message = "Room updated successfully." });
        }

        // ═════════════════════════════════════════════════════════════════
        //  BEDS
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/ward/beds/available ─────────────────────────────────
        [HttpGet("beds/available")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetAvailableBeds()
        {
            using var connection = new SqlConnection(_connectionString);
            var beds = await connection.QueryAsync(
                "sp_GetAvailableBeds",
                commandType: CommandType.StoredProcedure);
            return Ok(beds);
        }

        // ── GET /api/ward/beds/{id} ─────────────────────────────────────
        [HttpGet("beds/{id}")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetBedById(int id)
        {
            var bed = await _wardRepo.GetBedByIdAsync(id);
            if (bed == null)
                return NotFound(new { Message = "Bed not found." });
            return Ok(bed);
        }

        // ── GET /api/ward/beds/room/{roomId} ────────────────────────────
        [HttpGet("beds/room/{roomId}")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetBedsByRoom(int roomId)
        {
            var beds = await _wardRepo.GetBedsByRoomAsync(roomId);
            return Ok(beds);
        }

        // ── GET /api/ward/beds/status/{status} ──────────────────────────
        [HttpGet("beds/status/{status}")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetBedsByStatus(BedStatus status)
        {
            var beds = await _wardRepo.GetBedsByStatusAsync(status);
            return Ok(beds);
        }

        // ── POST /api/ward/beds ─────────────────────────────────────────
        [HttpPost("beds")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> CreateBed([FromBody] CreateBedDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var bed = new Bed
            {
                RoomId = dto.RoomId,
                BedNumber = dto.BedNumber,
                BedType = dto.BedType,
                DailyChargeAmount = dto.DailyChargeAmount,
                Status = BedStatus.Available
            };

            await _wardRepo.AddBedAsync(bed);
            await _wardRepo.SaveChangesAsync();

            return Ok(new { bed.BedId, Message = "Bed created successfully." });
        }

        // ── PUT /api/ward/beds/{id} ─────────────────────────────────────
        [HttpPut("beds/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateBed(int id, [FromBody] UpdateBedDto dto)
        {
            var bed = await _wardRepo.GetBedByIdAsync(id);
            if (bed == null)
                return NotFound(new { Message = "Bed not found." });

            bed.BedType = dto.BedType;
            bed.DailyChargeAmount = dto.DailyChargeAmount;
            bed.Status = dto.Status;

            _wardRepo.UpdateBed(bed);
            await _wardRepo.SaveChangesAsync();

            return Ok(new { Message = "Bed updated successfully." });
        }

        // ── DELETE /api/ward/beds/{id} ──────────────────────────────────
        [HttpDelete("beds/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteBed(int id)
        {
            var bed = await _wardRepo.GetBedByIdAsync(id);
            if (bed == null)
                return NotFound(new { Message = "Bed not found." });

            if (bed.Status == BedStatus.Occupied)
                return BadRequest(new { Message = "Cannot delete an occupied bed." });

            _wardRepo.RemoveBed(bed);
            await _wardRepo.SaveChangesAsync();

            return Ok(new { Message = "Bed deleted successfully." });
        }

        // ═════════════════════════════════════════════════════════════════
        //  BED ALLOCATIONS
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/ward/allocations/active ────────────────────────────
        [HttpGet("allocations/active")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetActiveAllocations()
        {
            using var connection = new SqlConnection(_connectionString);
            var allocations = await connection.QueryAsync(
                "sp_GetActiveAllocations",
                commandType: CommandType.StoredProcedure);
            return Ok(allocations);
        }

        // ── GET /api/ward/allocations/{id} ──────────────────────────────
        [HttpGet("allocations/{id}")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse")]
        public async Task<IActionResult> GetAllocationById(int id)
        {
            var allocation = await _wardRepo.GetAllocationByIdAsync(id);
            if (allocation == null)
                return NotFound(new { Message = "Allocation not found." });
            return Ok(allocation);
        }

        // ── GET /api/ward/allocations/patient/{patientId} ──────────────
        [HttpGet("allocations/patient/{patientId}")]
        [Authorize(Roles = "Admin,Doctor,Receptionist,Nurse,Patient,User")]
        public async Task<IActionResult> GetAllocationsByPatient(int patientId)
        {
            var allocations = await _wardRepo.GetAllocationsByPatientAsync(patientId);
            return Ok(allocations);
        }

        // ── POST /api/ward/allocations ──────────────────────────────────
        [HttpPost("allocations")]
        [Authorize(Roles = "Admin,Doctor,Receptionist")]
        public async Task<IActionResult> CreateAllocation([FromBody] CreateAllocationDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            // Check bed availability
            var bed = await _wardRepo.GetBedByIdAsync(dto.BedId);
            if (bed == null)
                return NotFound(new { Message = "Bed not found." });

            if (bed.Status != BedStatus.Available)
                return BadRequest(new { Message = $"Bed is currently {bed.Status}." });

            // Check if patient already has active allocation
            var existingAllocation = await _wardRepo.GetAllocationsByPatientAsync(dto.PatientId);
            if (existingAllocation.Any(a => a.Status == BedAllocationStatus.Active))
                return BadRequest(new { Message = "Patient already has an active bed allocation." });

            var allocation = new BedAllocation
            {
                BedId = dto.BedId,
                PatientId = dto.PatientId,
                AdmittedByDoctorId = dto.AdmittedByDoctorId,
                AdmissionDate = DateTime.Now,
                ExpectedDischargeDate = dto.ExpectedDischargeDate,
                AdmissionReason = dto.AdmissionReason,
                Status = BedAllocationStatus.Active
            };

            // Update bed status
            bed.Status = BedStatus.Occupied;
            _wardRepo.UpdateBed(bed);

            await _wardRepo.AddAllocationAsync(allocation);
            await _wardRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Admit", "BedAllocation", allocation.AllocationId.ToString(),
                newValues: $"Bed:{dto.BedId}, Patient:{dto.PatientId}", ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { allocation.AllocationId, Message = "Patient admitted successfully." });
        }

        // ── PUT /api/ward/allocations/{id}/discharge ────────────────────
        [HttpPut("allocations/{id}/discharge")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> DischargePatient(int id, [FromBody] DischargeDto dto)
        {
            var allocation = await _wardRepo.GetAllocationByIdAsync(id);
            if (allocation == null)
                return NotFound(new { Message = "Allocation not found." });

            if (allocation.Status != BedAllocationStatus.Active)
                return BadRequest(new { Message = "Allocation is not active." });

            allocation.Status = BedAllocationStatus.Discharged;
            allocation.ActualDischargeDate = DateTime.Now;
            if (!string.IsNullOrWhiteSpace(dto?.DischargeReason))
                allocation.DischargeNotes = dto.DischargeReason;
            _wardRepo.UpdateAllocation(allocation);

            // Free the bed
            var bed = await _wardRepo.GetBedByIdAsync(allocation.BedId);
            if (bed != null)
            {
                bed.Status = BedStatus.Available;
                _wardRepo.UpdateBed(bed);
            }

            await _wardRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Discharge", "BedAllocation", id.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { Message = "Patient discharged successfully." });
        }

        // ── PUT /api/ward/allocations/{id}/transfer ─────────────────────
        [HttpPut("allocations/{id}/transfer")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> TransferPatient(int id, [FromBody] TransferDto dto)
        {
            var allocation = await _wardRepo.GetAllocationByIdAsync(id);
            if (allocation == null)
                return NotFound(new { Message = "Allocation not found." });

            if (allocation.Status != BedAllocationStatus.Active)
                return BadRequest(new { Message = "Allocation is not active." });

            var newBed = await _wardRepo.GetBedByIdAsync(dto.NewBedId);
            if (newBed == null)
                return NotFound(new { Message = "New bed not found." });

            if (newBed.Status != BedStatus.Available)
                return BadRequest(new { Message = $"New bed is currently {newBed.Status}." });

            // Discharge from old bed
            allocation.Status = BedAllocationStatus.Transferred;
            allocation.ActualDischargeDate = DateTime.Now;
            _wardRepo.UpdateAllocation(allocation);

            // Free old bed
            var oldBed = await _wardRepo.GetBedByIdAsync(allocation.BedId);
            if (oldBed != null)
            {
                oldBed.Status = BedStatus.Available;
                _wardRepo.UpdateBed(oldBed);
            }

            // Create new allocation
            var newAllocation = new BedAllocation
            {
                BedId = dto.NewBedId,
                PatientId = allocation.PatientId,
                AdmittedByDoctorId = allocation.AdmittedByDoctorId,
                AdmissionDate = DateTime.Now,
                ExpectedDischargeDate = dto.ExpectedDischargeDate,
                AdmissionReason = dto.TransferReason ?? allocation.AdmissionReason,
                Status = BedAllocationStatus.Active
            };

            newBed.Status = BedStatus.Occupied;
            _wardRepo.UpdateBed(newBed);

            await _wardRepo.AddAllocationAsync(newAllocation);
            await _wardRepo.SaveChangesAsync();

            return Ok(new { newAllocation.AllocationId, Message = "Patient transferred successfully." });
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
