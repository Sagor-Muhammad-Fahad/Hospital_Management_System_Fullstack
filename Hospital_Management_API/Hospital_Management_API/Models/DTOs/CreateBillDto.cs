using HMS.Data.Entities;

namespace Hospital_Management_API.Models.DTOs
{
    public class CreateBillDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(20)]
        public string BillCode { get; set; } = string.Empty;
        public int PatientId { get; set; }
        public BillType BillType { get; set; }
        public decimal DiscountAmount { get; set; }
        public string? DiscountReason { get; set; }
        public decimal VatAmount { get; set; }
        [System.ComponentModel.DataAnnotations.Required]
        public List<CreateBillItemDto> Items { get; set; } = new();
    }

    public class CreateBillItemDto
    {
        [System.ComponentModel.DataAnnotations.Required]
        public string ItemDescription { get; set; } = string.Empty;
        public BillItemType ItemType { get; set; }
        public int? ReferenceId { get; set; }
        public int Quantity { get; set; } = 1;
        public decimal UnitPrice { get; set; }
    }

    public class UpdateBillDto
    {
        public decimal DiscountAmount { get; set; }
        public string? DiscountReason { get; set; }
        public decimal VatAmount { get; set; }
    }

    public class CreatePaymentDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(20)]
        public string PaymentCode { get; set; } = string.Empty;
        public int BillId { get; set; }
        public decimal Amount { get; set; }
        public PaymentMethod PaymentMethod { get; set; }
        public string? TransactionReference { get; set; }
        public string? MFSAccountNumber { get; set; }
        public string? Notes { get; set; }
    }

    public class EligibleChargeItemDto
    {
        public string SourceType { get; set; } = string.Empty;
        public string ItemType { get; set; } = string.Empty;
        public int ReferenceId { get; set; }
        public int? LabOrderId { get; set; }
        public string SourceCode { get; set; } = string.Empty;
        public string ItemDescription { get; set; } = string.Empty;
        public int Quantity { get; set; } = 1;
        public decimal UnitPrice { get; set; }
        public decimal Amount { get; set; }
        public DateTime ServiceDate { get; set; }
        public string Status { get; set; } = string.Empty;
    }

    public class PatientEligibleChargesResponseDto
    {
        public int PatientId { get; set; }
        public string PatientCode { get; set; } = string.Empty;
        public string PatientName { get; set; } = string.Empty;
        public bool HasAppointmentCharges { get; set; }
        public bool HasLabCharges { get; set; }
        public int AppointmentChargeCount { get; set; }
        public int LabChargeCount { get; set; }
        public decimal AppointmentSubTotal { get; set; }
        public decimal LabSubTotal { get; set; }
        public decimal SubTotal { get; set; }
        public string RecommendedBillType { get; set; } = "Appointment";
        public int UnpaidInvoiceCount { get; set; }
        public decimal UnpaidInvoiceDueAmount { get; set; }
        public List<string> UnpaidBillCodes { get; set; } = new();
        public List<EligibleChargeItemDto> Items { get; set; } = new();
    }
}
