using HMS.Data.Entities;

namespace Hospital_Management_API.Models.DTOs
{
    public class CreateAppointmentDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(20)]
        public string AppointmentCode { get; set; } = string.Empty;
        public int PatientId { get; set; }
        public int DoctorId { get; set; }
        public int DepartmentId { get; set; }
        public int? ScheduleId { get; set; }
        public DateTime AppointmentDate { get; set; }
        public TimeSpan AppointmentTime { get; set; }
        public AppointmentType AppointmentType { get; set; } = AppointmentType.New;
        public string? ReasonForVisit { get; set; }
        public decimal ConsultationFee { get; set; }
        public string? Notes { get; set; }
        public bool GenerateToken { get; set; } = true;
    }

    public class UpdateAppointmentDto
    {
        public DateTime AppointmentDate { get; set; }
        public TimeSpan AppointmentTime { get; set; }
        public AppointmentType AppointmentType { get; set; }
        public string? ReasonForVisit { get; set; }
        public decimal ConsultationFee { get; set; }
        public string? Notes { get; set; }
        public bool IsPaid { get; set; }
    }

    public class UpdateAppointmentStatusDto
    {
        public AppointmentStatus Status { get; set; }
        public string? CancelledReason { get; set; }
    }

    public class UpdateTokenStatusDto
    {
        public TokenStatus Status { get; set; }
    }
}
