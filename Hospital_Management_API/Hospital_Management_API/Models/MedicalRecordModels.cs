using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace HMS.Data.Entities
{
    public class MedicalRecord
    {
        [Key]
        public int RecordId { get; set; }

        public int PatientId { get; set; }
        public Patient Patient { get; set; } = null!;

        public int DoctorId { get; set; }
        public Doctor Doctor { get; set; } = null!;

        public int? AppointmentId { get; set; }
        public Appointment? Appointment { get; set; }

        public DateTime VisitDate { get; set; } = DateTime.Now;

        [Required, MaxLength(500)]
        public string ChiefComplaint { get; set; } = string.Empty;

        [MaxLength(1000)]
        public string? HistoryOfPresentIllness { get; set; }

        [Column(TypeName = "decimal(5,2)")]
        public decimal? HeightCm { get; set; }

        [Column(TypeName = "decimal(5,2)")]
        public decimal? WeightKg { get; set; }

        [MaxLength(10)]
        public string? BloodPressure { get; set; }         

        [Column(TypeName = "decimal(4,1)")]
        public decimal? TemperatureCelsius { get; set; }

        public int? PulseRate { get; set; }
        public int? RespiratoryRate { get; set; }

        [Column(TypeName = "decimal(4,1)")]
        public decimal? SpO2 { get; set; }

        [MaxLength(2000)]
        public string? ClinicalNotes { get; set; }

        public DateTime? FollowUpDate { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;

        
        [NotMapped]
        public decimal? Bmi     //Vai ata matar opor deya gase kisu buji nai
        {
            get
            {
                if (HeightCm is null || WeightKg is null || HeightCm.Value <= 0) return null;
                var heightInMeters = HeightCm.Value / 100m;
                return Math.Round(WeightKg.Value / (heightInMeters * heightInMeters), 1);
            }
        }

        [NotMapped]
        public string? PatientName => Patient != null ? $"{Patient.FirstName} {Patient.LastName}".TrimEnd(' ', '-') : null;

        [NotMapped]
        public string? PatientCode => Patient?.PatientCode;

        [NotMapped]
        public string? DoctorName => Doctor != null ? $"{Doctor.FirstName} {Doctor.LastName}".TrimEnd(' ', '-') : null;

        [NotMapped]
        public string? DoctorCode => Doctor?.DoctorCode;

        public ICollection<Diagnosis> Diagnoses { get; set; } = new List<Diagnosis>();
        public ICollection<Prescription> Prescriptions { get; set; } = new List<Prescription>();
    }

    public enum DiagnosisType
    {
        Primary, Secondary, Provisional, Confirmed
    }

    public class Diagnosis
    {
        public int DiagnosisId { get; set; }

        public int MedicalRecordId { get; set; }
        public MedicalRecord MedicalRecord { get; set; } = null!;

        [Required, MaxLength(200)]
        public string DiagnosisName { get; set; } = string.Empty;

        [MaxLength(10)]
        public string? ICD10Code { get; set; }

        public DiagnosisType? DiagnosisType { get; set; } = Entities.DiagnosisType.Provisional;

        [MaxLength(500)]
        public string? Notes { get; set; }

        public DateTime DiagnosedAt { get; set; } = DateTime.Now;
    }

    public class Prescription
    {
        public int PrescriptionId { get; set; }

        [Required, MaxLength(20)]
        public string PrescriptionCode { get; set; } = string.Empty;

        public int MedicalRecordId { get; set; }
        public MedicalRecord MedicalRecord { get; set; } = null!;

        public int PatientId { get; set; }
        public Patient Patient { get; set; } = null!;

        public int DoctorId { get; set; }
        public Doctor Doctor { get; set; } = null!;

        [NotMapped]
        public string? PatientName => Patient != null ? $"{Patient.FirstName} {Patient.LastName}".TrimEnd(' ', '-') : null;

        [NotMapped]
        public string? PatientCode => Patient?.PatientCode;

        [NotMapped]
        public string? DoctorName => Doctor != null ? $"{Doctor.FirstName} {Doctor.LastName}".TrimEnd(' ', '-') : null;

        [NotMapped]
        public string? DoctorCode => Doctor?.DoctorCode;

        public DateTime PrescriptionDate { get; set; } = DateTime.Now;

        [MaxLength(1000)]
        public string? AdviceNotes { get; set; }             

        public DateTime? FollowUpDate { get; set; }
        public bool IsDispensed { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public ICollection<PrescriptionItem> Items { get; set; } = new List<PrescriptionItem>();
    }

    public class PrescriptionItem
    {
        public int PrescriptionItemId { get; set; }

        public int PrescriptionId { get; set; }
        public Prescription Prescription { get; set; } = null!;

        public int MedicineId { get; set; }
        public Medicine Medicine { get; set; } = null!;

        [NotMapped]
        public string? MedicineName => Medicine?.MedicineName;

        [NotMapped]
        public string? Strength => Medicine?.Strength;

        
        [MaxLength(20)]
        public string? DosageInstruction { get; set; }

        [MaxLength(50)]
        public string? Frequency { get; set; }

        [MaxLength(50)]
        public string? Duration { get; set; }

        public int? Quantity { get; set; }

        [MaxLength(200)]
        public string? Instructions { get; set; }             

        [MaxLength(30)]
        public string? Route { get; set; }                    
    }
}
