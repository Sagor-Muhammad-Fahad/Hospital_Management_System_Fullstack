using HMS.Data.Entities;

namespace Hospital_Management_API.Models.DTOs
{
    public class CreateLabTestDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(150)]
        public string TestName { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(20)]
        public string TestCode { get; set; } = string.Empty;
        public string? Category { get; set; }
        public string? SampleType { get; set; }
        public decimal Price { get; set; }
        public decimal? NormalRangeMin { get; set; }
        public decimal? NormalRangeMax { get; set; }
        public string? Unit { get; set; }
        public int? TurnaroundTimeHours { get; set; }
    }

    public class UpdateLabTestDto
    {
        [System.ComponentModel.DataAnnotations.Required]
        public string TestName { get; set; } = string.Empty;
        public string? Category { get; set; }
        public string? SampleType { get; set; }
        public decimal Price { get; set; }
        public decimal? NormalRangeMin { get; set; }
        public decimal? NormalRangeMax { get; set; }
        public string? Unit { get; set; }
        public int? TurnaroundTimeHours { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class CreateLabOrderDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(20)]
        public string LabOrderCode { get; set; } = string.Empty;
        public int PatientId { get; set; }
        public int DoctorId { get; set; }
        public int? MedicalRecordId { get; set; }
        [System.ComponentModel.DataAnnotations.Required]
        public List<int> TestIds { get; set; } = new();
    }

    public class UpdateLabOrderStatusDto
    {
        public LabOrderStatus Status { get; set; }
    }

    public class CreateLabResultDto
    {
        public int LabOrderId { get; set; }
        public int LabTestId { get; set; }
        [System.ComponentModel.DataAnnotations.Required]
        public string ResultValue { get; set; } = string.Empty;
        public string? ResultNotes { get; set; }
        public bool IsAbnormal { get; set; }
    }

    public class VerifyOnlineReportRequestDto
    {
        [System.ComponentModel.DataAnnotations.Required(ErrorMessage = "UHID / Registration Number is required.")]
        [System.ComponentModel.DataAnnotations.MaxLength(30)]
        public string Uhid { get; set; } = string.Empty;

        [System.ComponentModel.DataAnnotations.Required(ErrorMessage = "Registered mobile number is required.")]
        [System.ComponentModel.DataAnnotations.MaxLength(25)]
        public string MobileNumber { get; set; } = string.Empty;
    }

    public class LinkedPatientLookupDto
    {
        public int PatientId { get; set; }
        public string Uhid { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string? FullNameBangla { get; set; }
        public string MaskedMobile { get; set; } = string.Empty;
        public int TotalReports { get; set; }
        public int PublishedReports { get; set; }
    }

    public class OnlineReportPatientSummaryDto
    {
        public int PatientId { get; set; }
        public string Uhid { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string? FullNameBangla { get; set; }
        public string Gender { get; set; } = string.Empty;
        public int Age { get; set; }
        public string MaskedMobile { get; set; } = string.Empty;
    }

    public class OnlineReportTestItemDto
    {
        public int LabTestId { get; set; }
        public string TestCode { get; set; } = string.Empty;
        public string TestName { get; set; } = string.Empty;
        public string? Category { get; set; }
        public string? SampleType { get; set; }
        public string ItemStatus { get; set; } = string.Empty;
        public string ResultStatus { get; set; } = string.Empty;
        public string? ResultValue { get; set; }
        public string? Unit { get; set; }
        public string? ReferenceRange { get; set; }
        public bool IsAbnormal { get; set; }
    }

    public class OnlineLabReportItemDto
    {
        public int LabOrderId { get; set; }
        public string ReportNumber { get; set; } = string.Empty;
        public string TestNames { get; set; } = string.Empty;
        public List<OnlineReportTestItemDto> Tests { get; set; } = new();
        public string DoctorName { get; set; } = string.Empty;
        public DateTime TestDate { get; set; }
        public DateTime? SampleCollectedAt { get; set; }
        public DateTime? PublishedDate { get; set; }
        public string OrderStatus { get; set; } = string.Empty;
        public string ReportStatus { get; set; } = string.Empty;
        public bool IsReady { get; set; }
        public bool IsDownloadable { get; set; }
        public bool HasMissingFile { get; set; }
        public bool IsPaid { get; set; }
        public int TotalTests { get; set; }
        public int CompletedTests { get; set; }
        public int VerifiedTests { get; set; }
        public string FileName { get; set; } = string.Empty;
    }

    public class VerifyOnlineReportResponseDto
    {
        public string VerificationToken { get; set; } = string.Empty;
        public DateTime ExpiresAt { get; set; }
        public OnlineReportPatientSummaryDto Patient { get; set; } = null!;
        public List<OnlineLabReportItemDto> Reports { get; set; } = new();
    }
}
