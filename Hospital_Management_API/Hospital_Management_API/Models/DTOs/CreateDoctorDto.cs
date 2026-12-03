using HMS.Data.Entities;

namespace Hospital_Management_API.Models.DTOs
{
    public class CreateDoctorDto
    {
        public int? UserId { get; set; }
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(20)]
        public string DoctorCode { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string FirstName { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string LastName { get; set; } = string.Empty;
        public string? FirstNameBangla { get; set; }
        public string? LastNameBangla { get; set; }
        public Gender Gender { get; set; }
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(20)]
        public string BMDCRegistrationNumber { get; set; } = string.Empty;
        public string? Designation { get; set; }
        public string? Qualification { get; set; }
        public int DepartmentId { get; set; }
        public string? Specialization { get; set; }
        public int? YearsOfExperience { get; set; }
        public string? GovtHospitalAffiliation { get; set; }
        public decimal ConsultationFee { get; set; }
        public decimal? FollowUpFee { get; set; }
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(15)]
        public string PhoneNumber { get; set; } = string.Empty;
        public string? Email { get; set; }
        public DateTime JoiningDate { get; set; }
        public string? Bio { get; set; }
        public string? ProfileImageUrl { get; set; }
    }

    public class UpdateDoctorDto
    {
        public int? UserId { get; set; }
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string FirstName { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string LastName { get; set; } = string.Empty;
        public string? FirstNameBangla { get; set; }
        public string? LastNameBangla { get; set; }
        public Gender? Gender { get; set; }
        public string? Designation { get; set; }
        public string? Qualification { get; set; }
        public int DepartmentId { get; set; }
        public string? Specialization { get; set; }
        public int? YearsOfExperience { get; set; }
        public string? GovtHospitalAffiliation { get; set; }
        public decimal ConsultationFee { get; set; }
        public decimal? FollowUpFee { get; set; }
        [System.ComponentModel.DataAnnotations.Required]
        public string PhoneNumber { get; set; } = string.Empty;
        public string? Email { get; set; }
        public DateTime? JoiningDate { get; set; }
        public bool IsAvailable { get; set; } = true;
        public string? Bio { get; set; }
        public string? ProfileImageUrl { get; set; }
    }

    public class CreateScheduleDto
    {
        public byte DayOfWeek { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
        public int? RoomId { get; set; }
        public int MaxAppointments { get; set; } = 20;
        public int SlotDurationMinutes { get; set; } = 15;
        public DateTime? EffectiveFrom { get; set; }
        public DateTime? EffectiveTo { get; set; }
    }

    public class UpdateScheduleDto
    {
        public byte DayOfWeek { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
        public int? RoomId { get; set; }
        public int MaxAppointments { get; set; } = 20;
        public int SlotDurationMinutes { get; set; } = 15;
        public DateTime? EffectiveFrom { get; set; }
        public DateTime? EffectiveTo { get; set; }
        public bool IsActive { get; set; } = true;
    }
}
