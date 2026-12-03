using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace HMS.Data.Entities
{
    public enum Gender
    {
        Male,
        Female,
        Other
    }

    public enum BloodGroup
    {
        APositive, ANegative,
        BPositive, BNegative,
        ABPositive, ABNegative,
        OPositive, ONegative
    }

    public enum Division
    {
        Dhaka, Chattogram, Rajshahi, Khulna, Barishal, Sylhet, Rangpur, Mymensingh
    }

   

    public class Department
    {
        public int DepartmentId { get; set; }

        [Required, MaxLength(100)]
        public string DepartmentName { get; set; } = string.Empty;

        [MaxLength(300)]
        public string? Description { get; set; }

        [MaxLength(10)]
        public string? FloorNumber { get; set; }

        public int? HeadDoctorId { get; set; }
        public Doctor? HeadDoctor { get; set; }

        public bool IsActive { get; set; } = true;
        public bool IsDeleted { get; set; }
        public DateTime? DeletedAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public ICollection<Doctor> Doctors { get; set; } = new List<Doctor>();
        public ICollection<Room> Rooms { get; set; } = new List<Room>();
    }

    public class Doctor
    {
        public int DoctorId { get; set; }

        public int? UserId { get; set; }
        public User? User { get; set; }

        [Required, MaxLength(20)]
        public string DoctorCode { get; set; } = string.Empty;

        [Required, MaxLength(100)]
        public string FirstName { get; set; } = string.Empty;

        [Required, MaxLength(100)]
        public string LastName { get; set; } = string.Empty;

        [MaxLength(100)]
        public string? FirstNameBangla { get; set; }

        [MaxLength(100)]
        public string? LastNameBangla { get; set; }

        public Gender Gender { get; set; }

       
        [Required, MaxLength(20)]
        public string BMDCRegistrationNumber { get; set; } = string.Empty;

        [MaxLength(100)]
        public string? Designation { get; set; }            

        [MaxLength(300)]
        public string? Qualification { get; set; }            

        public int DepartmentId { get; set; }
        public Department Department { get; set; } = null!;

        [MaxLength(150)]
        public string? Specialization { get; set; }

        public int? YearsOfExperience { get; set; }

       
        [MaxLength(200)]
        public string? GovtHospitalAffiliation { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal ConsultationFee { get; set; }           

        [Column(TypeName = "decimal(10,2)")]
        public decimal? FollowUpFee { get; set; }               

        [MaxLength(15)]
        public string? PhoneNumber { get; set; }

        [MaxLength(100)]
        public string? Email { get; set; }

        public DateTime? JoiningDate { get; set; }
        public bool IsAvailable { get; set; } = true;

        [MaxLength(1000)]
        public string? Bio { get; set; }

        [MaxLength(500)]
        public string? ProfileImageUrl { get; set; }

        public bool IsActive { get; set; } = true;
        public bool IsDeleted { get; set; }
        public DateTime? DeletedAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public ICollection<DoctorSchedule> Schedules { get; set; } = new List<DoctorSchedule>();
        public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
    }

    public class DoctorSchedule
    {
        [Key]
        public int ScheduleId { get; set; }

        public int DoctorId { get; set; }
        public Doctor Doctor { get; set; } = null!;

       
        public byte DayOfWeek { get; set; }

        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }

        public int? RoomId { get; set; }
        public Room? Room { get; set; }

        public int MaxAppointments { get; set; } = 20;
        public int SlotDurationMinutes { get; set; } = 15;
        public bool IsActive { get; set; } = true;

        public DateTime? EffectiveFrom { get; set; }
        public DateTime? EffectiveTo { get; set; }
    }

    public class Patient
    {
        public int PatientId { get; set; }

        
        public int? UserId { get; set; }
        public User? User { get; set; }

        [Required, MaxLength(20)]
        public string PatientCode { get; set; } = string.Empty;   

        [Required, MaxLength(100)]
        public string FirstName { get; set; } = string.Empty;

        [Required, MaxLength(100)]
        public string LastName { get; set; } = string.Empty;

        [MaxLength(100)]
        public string? FirstNameBangla { get; set; }

        [MaxLength(100)]
        public string? LastNameBangla { get; set; }

        public DateTime DateOfBirth { get; set; }
        public Gender Gender { get; set; }
        public BloodGroup? BloodGroup { get; set; }

        
        [MaxLength(17)]
        public string? NIDNumber { get; set; }

        [MaxLength(20)]
        public string? BirthCertificateNumber { get; set; }        

        [MaxLength(20)]
        public string? Religion { get; set; }

        [MaxLength(20)]
        public string? MaritalStatus { get; set; }

        [MaxLength(100)]
        public string? Occupation { get; set; }

   

        [Required, MaxLength(15)]
        public string PhoneNumber { get; set; } = string.Empty;

        [MaxLength(15)]
        public string? AlternatePhoneNumber { get; set; }

        [MaxLength(100)]
        public string? Email { get; set; }

        public Division PresentDivision { get; set; }
        [Required, MaxLength(30)]
        public string PresentDistrict { get; set; } = string.Empty;
        [Required, MaxLength(30)]
        public string PresentUpazila { get; set; } = string.Empty;
        [Required, MaxLength(200)]
        public string PresentAddressLine { get; set; } = string.Empty;

        
        public Division? PermanentDivision { get; set; }
        [MaxLength(30)]
        public string? PermanentDistrict { get; set; }
        [MaxLength(30)]
        public string? PermanentUpazila { get; set; }
        [MaxLength(200)]
        public string? PermanentAddressLine { get; set; }

        [MaxLength(100)]
        public string? GuardianName { get; set; }                  
        [MaxLength(30)]
        public string? GuardianRelation { get; set; }
        [MaxLength(15)]
        public string? GuardianPhone { get; set; }

        [Required, MaxLength(100)]
        public string EmergencyContactName { get; set; } = string.Empty;
        [Required, MaxLength(30)]
        public string EmergencyContactRelation { get; set; } = string.Empty;
        [Required, MaxLength(15)]
        public string EmergencyContactPhone { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? Allergies { get; set; }
        [MaxLength(500)]
        public string? ChronicConditions { get; set; }

        public bool IsActive { get; set; } = true;
        public bool IsDeleted { get; set; }
        public DateTime? DeletedAt { get; set; }
        public DateTime RegisteredAt { get; set; } = DateTime.Now;

        public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
        public ICollection<MedicalRecord> MedicalRecords { get; set; } = new List<MedicalRecord>();
        public ICollection<Bill> Bills { get; set; } = new List<Bill>();
    }
}
