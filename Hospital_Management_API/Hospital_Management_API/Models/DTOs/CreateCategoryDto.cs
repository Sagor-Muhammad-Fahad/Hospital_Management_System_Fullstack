using HMS.Data.Entities;

namespace Hospital_Management_API.Models.DTOs
{
    public class CreateCategoryDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string CategoryName { get; set; } = string.Empty;
        public string? Description { get; set; }
    }

    public class CreateMedicineDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(150)]
        public string MedicineName { get; set; } = string.Empty;
        public string? GenericName { get; set; }
        public string? BrandName { get; set; }
        public string? Manufacturer { get; set; }
        public int CategoryId { get; set; }
        public string? Strength { get; set; }
        public MedicineForm? Form { get; set; }
        public decimal UnitPrice { get; set; }
        public int? UnitsPerStrip { get; set; }
        public bool RequiresPrescription { get; set; } = true;
        public string? DrugRegistrationNumber { get; set; }
    }

    public class UpdateMedicineDto
    {
        [System.ComponentModel.DataAnnotations.Required]
        public string MedicineName { get; set; } = string.Empty;
        public string? GenericName { get; set; }
        public string? BrandName { get; set; }
        public string? Manufacturer { get; set; }
        public int CategoryId { get; set; }
        public string? Strength { get; set; }
        public MedicineForm? Form { get; set; }
        public decimal UnitPrice { get; set; }
        public int? UnitsPerStrip { get; set; }
        public bool RequiresPrescription { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class CreateStockDto
    {
        public int MedicineId { get; set; }
        [System.ComponentModel.DataAnnotations.Required]
        public string BatchNumber { get; set; } = string.Empty;
        public int QuantityInStock { get; set; }
        public decimal? PurchasePrice { get; set; }
        public DateTime ExpiryDate { get; set; }
        public DateTime? ManufactureDate { get; set; }
        public string? SupplierName { get; set; }
        public int ReorderLevel { get; set; } = 10;
    }

    public class UpdateStockDto
    {
        public int QuantityInStock { get; set; }
        public int ReorderLevel { get; set; } = 10;
    }

    public class CreatePharmacyOrderDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(20)]
        public string OrderCode { get; set; } = string.Empty;
        public int? PatientId { get; set; }
        public int? PrescriptionId { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal PaidAmount { get; set; }
        [System.ComponentModel.DataAnnotations.Required]
        public List<CreatePharmacyOrderItemDto> Items { get; set; } = new();
    }

    public class CreatePharmacyOrderItemDto
    {
        public int MedicineId { get; set; }
        public int? StockId { get; set; }
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
    }

    public class UpdatePharmacyOrderStatusDto
    {
        public PharmacyOrderStatus Status { get; set; }
    }
}
