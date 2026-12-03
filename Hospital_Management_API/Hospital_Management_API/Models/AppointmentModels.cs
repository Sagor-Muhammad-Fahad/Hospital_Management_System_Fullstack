using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace HMS.Data.Entities
{
    public enum AppointmentStatus
    {
        Pending, Confirmed, CheckedIn, InProgress, Completed, Cancelled, NoShow
    }

    public enum AppointmentType
    {
        New,
        FollowUp
    }

    public class Appointment
    {
        public int AppointmentId { get; set; }

        [Required, MaxLength(20)]
        public string AppointmentCode { get; set; } = string.Empty;

        public int PatientId { get; set; }
        public Patient Patient { get; set; } = null!;

        public int DoctorId { get; set; }
        public Doctor Doctor { get; set; } = null!;

        public int DepartmentId { get; set; }
        public Department Department { get; set; } = null!;

        public int? ScheduleId { get; set; }
        public DoctorSchedule? Schedule { get; set; }

        public DateTime AppointmentDate { get; set; }
        public TimeSpan AppointmentTime { get; set; }

        public AppointmentStatus Status { get; set; } = AppointmentStatus.Pending;
        public AppointmentType AppointmentType { get; set; } = AppointmentType.New;

        [MaxLength(500)]
        public string? ReasonForVisit { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal ConsultationFee { get; set; }

        public bool IsPaid { get; set; }
        public DateTime BookedAt { get; set; } = DateTime.Now;

        
        public int? BookedByUserId { get; set; }
        public User? BookedByUser { get; set; }

        [MaxLength(200)]
        public string? CancelledReason { get; set; }

        [MaxLength(500)]
        public string? Notes { get; set; }

        public AppointmentToken? Token { get; set; }
    }

    public enum TokenStatus
    {
        Waiting, Called, Served, Skipped
    }

    
    public class AppointmentToken
    {
        [Key]
        public int TokenId { get; set; }

        public int AppointmentId { get; set; }
        public Appointment Appointment { get; set; } = null!;

        public int TokenNumber { get; set; }
        public DateTime TokenDate { get; set; }

        public int DoctorId { get; set; }
        public Doctor Doctor { get; set; } = null!;

        public DateTime IssuedAt { get; set; } = DateTime.Now;
        public DateTime? CalledAt { get; set; }
        public TokenStatus Status { get; set; } = TokenStatus.Waiting;
    }
}
