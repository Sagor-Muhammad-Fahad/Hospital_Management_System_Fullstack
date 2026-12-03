using HMS.Data.Entities;

namespace Hospital_Management_API.Models.DTOs
{
    public class CreateRoomDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(20)]
        public string RoomNumber { get; set; } = string.Empty;
        public RoomType RoomType { get; set; }
        public string? FloorNumber { get; set; }
        public int? DepartmentId { get; set; }
        public int Capacity { get; set; }
        public decimal DailyChargeAmount { get; set; }
    }

    public class UpdateRoomDto
    {
        public RoomType RoomType { get; set; }
        public string? FloorNumber { get; set; }
        public int? DepartmentId { get; set; }
        public int Capacity { get; set; }
        public decimal DailyChargeAmount { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class CreateBedDto
    {
        public int RoomId { get; set; }
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(20)]
        public string BedNumber { get; set; } = string.Empty;
        public string? BedType { get; set; }
        public decimal DailyChargeAmount { get; set; }
    }

    public class UpdateBedDto
    {
        public string? BedType { get; set; }
        public decimal DailyChargeAmount { get; set; }
        public BedStatus Status { get; set; }
    }

    public class CreateAllocationDto
    {
        public int BedId { get; set; }
        public int PatientId { get; set; }
        public int? AdmittedByDoctorId { get; set; }
        public DateTime? ExpectedDischargeDate { get; set; }
        [System.ComponentModel.DataAnnotations.Required]
        public string AdmissionReason { get; set; } = string.Empty;
    }

    public class DischargeDto
    {
        public string? DischargeReason { get; set; }
    }

    public class TransferDto
    {
        public int NewBedId { get; set; }
        public string? TransferReason { get; set; }
        public DateTime? ExpectedDischargeDate { get; set; }
    }
}
