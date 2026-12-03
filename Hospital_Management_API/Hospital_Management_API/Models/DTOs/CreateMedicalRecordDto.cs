using HMS.Data.Entities;

namespace Hospital_Management_API.Models.DTOs
{
    public class CreateMedicalRecordDto
    {
        public int PatientId { get; set; }
        public int DoctorId { get; set; }
        public int? AppointmentId { get; set; }
        public DateTime? VisitDate { get; set; }
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(500)]
        public string ChiefComplaint { get; set; } = string.Empty;
        public string? HistoryOfPresentIllness { get; set; }
        public decimal? HeightCm { get; set; }
        public decimal? WeightKg { get; set; }
        public string? BloodPressure { get; set; }
        public decimal? TemperatureCelsius { get; set; }
        public int? PulseRate { get; set; }
        public int? RespiratoryRate { get; set; }
        public decimal? SpO2 { get; set; }
        public string? ClinicalNotes { get; set; }
        public DateTime? FollowUpDate { get; set; }
        public List<CreateDiagnosisDto>? Diagnoses { get; set; }
    }

    public class UpdateMedicalRecordDto
    {
        [System.ComponentModel.DataAnnotations.Required]
        public string ChiefComplaint { get; set; } = string.Empty;
        public string? HistoryOfPresentIllness { get; set; }
        public decimal? HeightCm { get; set; }
        public decimal? WeightKg { get; set; }
        public string? BloodPressure { get; set; }
        public decimal? TemperatureCelsius { get; set; }
        public int? PulseRate { get; set; }
        public int? RespiratoryRate { get; set; }
        public decimal? SpO2 { get; set; }
        public string? ClinicalNotes { get; set; }
        public DateTime? FollowUpDate { get; set; }
    }

    public class CreateDiagnosisDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(200)]
        public string DiagnosisName { get; set; } = string.Empty;
        public string? ICD10Code { get; set; }
        public DiagnosisType DiagnosisType { get; set; } = DiagnosisType.Provisional;
        public string? Notes { get; set; }
    }

    public class CreatePrescriptionDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(20)]
        public string PrescriptionCode { get; set; } = string.Empty;
        public int PatientId { get; set; }
        public int DoctorId { get; set; }
        public string? AdviceNotes { get; set; }
        public DateTime? FollowUpDate { get; set; }
        public List<CreatePrescriptionItemDto>? Items { get; set; }
    }

    public class CreatePrescriptionItemDto
    {
        public int MedicineId { get; set; }
        public string? DosageInstruction { get; set; }
        public string? Frequency { get; set; }
        public string? Duration { get; set; }
        public int? Quantity { get; set; }
        public string? Instructions { get; set; }
        public string? Route { get; set; }
    }
}
