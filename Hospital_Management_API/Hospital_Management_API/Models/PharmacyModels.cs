using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace HMS.Data.Entities
{
    public class MedicineCategory
    {
        [Key]
        public int CategoryId { get; set; }

        [Required, MaxLength(100)]
        public string CategoryName { get; set; } = string.Empty;    // Antibiotic, Analgesic, Antipyretic...

        [MaxLength(300)]
        public string? Description { get; set; }

        public ICollection<Medicine> Medicines { get; set; } = new List<Medicine>();
    }

    public enum MedicineForm
    {
        Tablet, Capsule, Syrup, Injection, Ointment, Drop, Inhaler, Other
    }

    public class Medicine
    {
        public int MedicineId { get; set; }

        [Required, MaxLength(150)]
        public string MedicineName { get; set; } = string.Empty;

        [MaxLength(150)]
        public string? GenericName { get; set; }

        [MaxLength(150)]
        public string? BrandName { get; set; }

        // e.g. Square, Beximco, Incepta, Renata
        [MaxLength(100)]
        public string? Manufacturer { get; set; }

        public int CategoryId { get; set; }
        public MedicineCategory Category { get; set; } = null!;

        [MaxLength(30)]
        public string? Strength { get; set; }                       

        public MedicineForm? Form { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal UnitPrice { get; set; }                      
        public int? UnitsPerStrip { get; set; }

        public bool RequiresPrescription { get; set; } = true;

        
        [MaxLength(30)]
        public string? DrugRegistrationNumber { get; set; }

        public bool IsActive { get; set; } = true;
        public bool IsDeleted { get; set; }
        public DateTime? DeletedAt { get; set; }

        public ICollection<MedicineStock> StockBatches { get; set; } = new List<MedicineStock>();
    }

    public class MedicineStock
    {
        [Key]
        public int StockId { get; set; }

        public int MedicineId { get; set; }
        public Medicine Medicine { get; set; } = null!;

        [Required, MaxLength(50)]
        public string BatchNumber { get; set; } = string.Empty;

        public int QuantityInStock { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal? PurchasePrice { get; set; }

        public DateTime ExpiryDate { get; set; }
        public DateTime? ManufactureDate { get; set; }

        [MaxLength(100)]
        public string? SupplierName { get; set; }

        public DateTime ReceivedDate { get; set; } = DateTime.Now;
        public int ReorderLevel { get; set; } = 10;
    }

    public enum PharmacyOrderStatus
    {
        Pending, Processing, Ready, Delivered, Cancelled
    }

    public class PharmacyOrder
    {
        public int PharmacyOrderId { get; set; }

        [Required, MaxLength(20)]
        public string OrderCode { get; set; } = string.Empty;

        
        public int? PatientId { get; set; }
        public Patient? Patient { get; set; }

        public int? PrescriptionId { get; set; }
        public Prescription? Prescription { get; set; }

        public DateTime OrderDate { get; set; } = DateTime.Now;

        [Column(TypeName = "decimal(10,2)")]
        public decimal TotalAmount { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal DiscountAmount { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal PaidAmount { get; set; }

        public PharmacyOrderStatus Status { get; set; } = PharmacyOrderStatus.Pending;

        public int? ProcessedByUserId { get; set; }
        public User? ProcessedByUser { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public ICollection<PharmacyOrderItem> Items { get; set; } = new List<PharmacyOrderItem>();
    }

    public class PharmacyOrderItem
    {
        [Key]
        public int OrderItemId { get; set; }

        public int PharmacyOrderId { get; set; }
        public PharmacyOrder PharmacyOrder { get; set; } = null!;

        public int MedicineId { get; set; }
        public Medicine Medicine { get; set; } = null!;

        
        public int? StockId { get; set; }
        public MedicineStock? Stock { get; set; }

        public int Quantity { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal UnitPrice { get; set; }

        [Column(TypeName = "decimal(10,2)")]
        public decimal Subtotal { get; set; }                        
    }
}
