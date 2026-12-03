using HMS.Data.Entities;

namespace Hospital_Management_API.Models.DTOs
{
    public class CreatePatientDto
    {
        public int? UserId { get; set; }
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(20)]
        public string PatientCode { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string FirstName { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string LastName { get; set; } = string.Empty;
        public string? FirstNameBangla { get; set; }
        public string? LastNameBangla { get; set; }
        public DateTime DateOfBirth { get; set; }
        public Gender Gender { get; set; }
        public BloodGroup? BloodGroup { get; set; }
        public string? NIDNumber { get; set; }
        public string? BirthCertificateNumber { get; set; }
        public string? Religion { get; set; }
        public string? MaritalStatus { get; set; }
        public string? Occupation { get; set; }
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(15)]
        public string PhoneNumber { get; set; } = string.Empty;
        public string? AlternatePhoneNumber { get; set; }
        public string? Email { get; set; }
        public Division PresentDivision { get; set; }
        [System.ComponentModel.DataAnnotations.Required]
        public string PresentDistrict { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required]
        public string PresentUpazila { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required]
        public string PresentAddressLine { get; set; } = string.Empty;
        public Division? PermanentDivision { get; set; }
        public string? PermanentDistrict { get; set; }
        public string? PermanentUpazila { get; set; }
        public string? PermanentAddressLine { get; set; }
        public string? GuardianName { get; set; }
        public string? GuardianRelation { get; set; }
        public string? GuardianPhone { get; set; }
        [System.ComponentModel.DataAnnotations.Required]
        public string EmergencyContactName { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required]
        public string EmergencyContactRelation { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required]
        public string EmergencyContactPhone { get; set; } = string.Empty;
        public string? Allergies { get; set; }
        public string? ChronicConditions { get; set; }
    }

    public class UpdatePatientDto
    {
        [System.ComponentModel.DataAnnotations.Required]
        public string FirstName { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required]
        public string LastName { get; set; } = string.Empty;
        public string? FirstNameBangla { get; set; }
        public string? LastNameBangla { get; set; }
        public DateTime DateOfBirth { get; set; }
        public Gender Gender { get; set; }
        public BloodGroup? BloodGroup { get; set; }
        public string? Religion { get; set; }
        public string? MaritalStatus { get; set; }
        public string? Occupation { get; set; }
        [System.ComponentModel.DataAnnotations.Required]
        public string PhoneNumber { get; set; } = string.Empty;
        public string? AlternatePhoneNumber { get; set; }
        public string? Email { get; set; }
        public Division PresentDivision { get; set; }
        [System.ComponentModel.DataAnnotations.Required]
        public string PresentDistrict { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required]
        public string PresentUpazila { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required]
        public string PresentAddressLine { get; set; } = string.Empty;
        public Division? PermanentDivision { get; set; }
        public string? PermanentDistrict { get; set; }
        public string? PermanentUpazila { get; set; }
        public string? PermanentAddressLine { get; set; }
        public string? GuardianName { get; set; }
        public string? GuardianRelation { get; set; }
        public string? GuardianPhone { get; set; }
        [System.ComponentModel.DataAnnotations.Required]
        public string EmergencyContactName { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required]
        public string EmergencyContactRelation { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required]
        public string EmergencyContactPhone { get; set; } = string.Empty;
        public string? Allergies { get; set; }
        public string? ChronicConditions { get; set; }
    }
}
