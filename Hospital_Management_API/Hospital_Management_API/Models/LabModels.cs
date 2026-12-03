using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace HMS.Data.Entities
{
    public class LabTest
    {
        public int LabTestId { get; set; }

        [Required, MaxLength(100)]
        public string TestName { get; set; } = string.Empty;

        [Required, MaxLength(20)]
        public string TestCode { get; set; } = string.Empty;

        [MaxLength(50)]
        public string? Category { get; set; }

        [MaxLength(50)]
        public string? SampleType { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal Price { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal? NormalRangeMin { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal? NormalRangeMax { get; set; }

        [MaxLength(20)]
        public string? Unit { get; set; }

        public int? TurnaroundTimeHours { get; set; }

        public bool IsActive { get; set; } = true;
        public bool IsDeleted { get; set; }
        public DateTime? DeletedAt { get; set; }

        // Navigation
        public ICollection<LabOrderItem> OrderItems { get; set; } = new List<LabOrderItem>();
    }

    public enum LabOrderStatus
    {
        Ordered, SampleCollected, InProgress, Completed, Cancelled
    }

    public class LabOrder
    {
        public int LabOrderId { get; set; }

        [Required, MaxLength(20)]
        public string LabOrderCode { get; set; } = string.Empty;

        public int PatientId { get; set; }
        public Patient Patient { get; set; } = null!;

        public int DoctorId { get; set; }
        public Doctor Doctor { get; set; } = null!;

        public int? MedicalRecordId { get; set; }
        public MedicalRecord? MedicalRecord { get; set; }

        public DateTime OrderDate { get; set; } = DateTime.UtcNow;
        public LabOrderStatus Status { get; set; } = LabOrderStatus.Ordered;

        [Column(TypeName = "decimal(10,2)")]
        public decimal TotalAmount { get; set; }

        public bool IsPaid { get; set; }

        public DateTime? SampleCollectedAt { get; set; }
        public int? SampleCollectedByUserId { get; set; }
        [MaxLength(100)]
        public string? SampleCollectedBy { get; set; }
        public User? SampleCollectedByUser { get; set; }

        // Navigation
        public ICollection<LabOrderItem> Items { get; set; } = new List<LabOrderItem>();
        public ICollection<LabResult> Results { get; set; } = new List<LabResult>();
    }

    public class LabOrderItem
    {
        public int LabOrderItemId { get; set; }

        public int LabOrderId { get; set; }
        public LabOrder LabOrder { get; set; } = null!;

        public int LabTestId { get; set; }
        public LabTest LabTest { get; set; } = null!;

        [Column(TypeName = "decimal(10,2)")]
        public decimal Price { get; set; }

        [Required, MaxLength(20)]
        public string Status { get; set; } = "Ordered";

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public enum LabResultStatus
    {
        Pending, Completed, Verified
    }

    public class LabResult
    {
        public int LabResultId { get; set; }

        public int LabOrderId { get; set; }
        public LabOrder LabOrder { get; set; } = null!;

        public int LabTestId { get; set; }
        public LabTest LabTest { get; set; } = null!;

        [MaxLength(100)]
        public string? ResultValue { get; set; }

        [MaxLength(500)]
        public string? ResultNotes { get; set; }

        public bool IsAbnormal { get; set; }

        public int? VerifiedByUserId { get; set; }
        public User? VerifiedByUser { get; set; }

        public DateTime? ResultDate { get; set; }
        public LabResultStatus Status { get; set; } = LabResultStatus.Pending;
    }
}