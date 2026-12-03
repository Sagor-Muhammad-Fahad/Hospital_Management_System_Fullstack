using HMS.Data.Entities;

namespace HMS.Interface
{
    /// <summary>
    /// Repository contract for pharmacy-domain entities:
    /// <see cref="MedicineCategory"/>, <see cref="Medicine"/>,
    /// <see cref="MedicineStock"/>, <see cref="PharmacyOrder"/>, and <see cref="PharmacyOrderItem"/>.
    /// </summary>
    public interface IPharmacyRepository : IRepository<Medicine>
    {
        // ── Categories ──────────────────────────────────────────────────
        Task<IEnumerable<MedicineCategory>> GetAllCategoriesAsync();
        Task<MedicineCategory?> GetCategoryByIdAsync(int categoryId);
        Task<MedicineCategory?> GetCategoryByNameAsync(string categoryName);
        Task AddCategoryAsync(MedicineCategory category);
        void UpdateCategory(MedicineCategory category);
        void RemoveCategory(MedicineCategory category);

        // ── Medicines ───────────────────────────────────────────────────
        Task<Medicine?> GetMedicineWithStockAsync(int medicineId);
        Task<IEnumerable<Medicine>> GetByCategoryAsync(int categoryId);
        Task<IEnumerable<Medicine>> SearchMedicinesAsync(string searchTerm);
        Task<IEnumerable<Medicine>> GetMedicinesRequiringPrescriptionAsync();

        // ── Stock / batches ─────────────────────────────────────────────
        Task<IEnumerable<MedicineStock>> GetStockByMedicineAsync(int medicineId);
        Task<IEnumerable<MedicineStock>> GetLowStockItemsAsync();
        Task<IEnumerable<MedicineStock>> GetExpiringStockAsync(DateTime beforeDate);
        Task AddStockAsync(MedicineStock stock);
        void UpdateStock(MedicineStock stock);

        // ── Pharmacy orders ─────────────────────────────────────────────
        Task<PharmacyOrder?> GetOrderByIdAsync(int orderId);
        Task<PharmacyOrder?> GetOrderByCodeAsync(string orderCode);
        Task<PharmacyOrder?> GetOrderWithItemsAsync(int orderId);
        Task<IEnumerable<PharmacyOrder>> GetOrdersByPatientAsync(int patientId);
        Task<IEnumerable<PharmacyOrder>> GetOrdersByStatusAsync(PharmacyOrderStatus status);
        Task<IEnumerable<PharmacyOrder>> GetPendingOrdersAsync();
        Task AddOrderAsync(PharmacyOrder order);
        void UpdateOrder(PharmacyOrder order);
    }
}
