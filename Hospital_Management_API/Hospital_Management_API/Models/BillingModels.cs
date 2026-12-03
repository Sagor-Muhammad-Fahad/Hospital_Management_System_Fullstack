using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace HMS.Data.Entities
{
    public enum BillType
    {
        Appointment, LabTest, Pharmacy, Admission, Combined
    }

    public enum BillStatus
    {
        Unpaid, PartiallyPaid, Paid, Cancelled
    }

    public class Bill
    {
        public int BillId { get; set; }

        [Required, MaxLength(20)]
        public string BillCode { get; set; } = string.Empty;

        public int PatientId { get; set; }
        public Patient Patient { get; set; } = null!;

        public DateTime BillDate { get; set; } = DateTime.Now;
        public BillType BillType { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal SubTotal { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal DiscountAmount { get; set; }

     
        [MaxLength(100)]
        public string? DiscountReason { get; set; }

        
        [Column(TypeName = "decimal(10,2)")]
        public decimal VatAmount { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal TotalAmount { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal PaidAmount { get; set; }

        
        [Column(TypeName = "decimal(10,2)")]
        public decimal DueAmount { get; set; }

        public BillStatus Status { get; set; } = BillStatus.Unpaid;

        public int CreatedByUserId { get; set; }
        public User CreatedByUser { get; set; } = null!;

        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public ICollection<BillItem> Items { get; set; } = new List<BillItem>();
        public ICollection<Payment> Payments { get; set; } = new List<Payment>();
    }

    public enum BillItemType
    {
        Consultation, LabTest, Medicine, RoomCharge, Other
    }

    public class BillItem
    {
        public int BillItemId { get; set; }

        public int BillId { get; set; }
        public Bill Bill { get; set; } = null!;

        [Required, MaxLength(200)]
        public string ItemDescription { get; set; } = string.Empty;

        public BillItemType ItemType { get; set; }

        
        public int? ReferenceId { get; set; }

        public int Quantity { get; set; } = 1;

        [Column(TypeName = "decimal(10,2)")]
        public decimal UnitPrice { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal Amount { get; set; }
    }

    public enum PaymentMethod
    {
        Cash, Card, bKash, Nagad, Rocket, BankTransfer
    }

    public enum PaymentStatus
    {
        Success, Pending, Failed, Refunded
    }

    public class Payment
    {
        public int PaymentId { get; set; }

        [Required, MaxLength(20)]
        public string PaymentCode { get; set; } = string.Empty;

        public int BillId { get; set; }
        public Bill Bill { get; set; } = null!;

        public DateTime PaymentDate { get; set; } = DateTime.Now;

        [Column(TypeName = "decimal(10,2)")]
        public decimal Amount { get; set; }

        public PaymentMethod PaymentMethod { get; set; }

        // bKash / Nagad / Rocket transaction ID
        [MaxLength(100)]
        public string? TransactionReference { get; set; }

        // The mobile number used for the Mobile Financial Service (MFS) payment
        [MaxLength(15)]
        public string? MFSAccountNumber { get; set; }

        public int? ReceivedByUserId { get; set; }
        public User? ReceivedByUser { get; set; }

        public PaymentStatus Status { get; set; } = PaymentStatus.Success;

        [MaxLength(200)]
        public string? Notes { get; set; }
    }
}
