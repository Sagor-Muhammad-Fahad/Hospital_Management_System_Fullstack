using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Microsoft.EntityFrameworkCore;

namespace HMS.Repository
{
    public class PharmacyRepository : Repository<Medicine>, IPharmacyRepository
    {
        public PharmacyRepository(ApplicationDbContext context) : base(context) { }

        // ── Categories ──────────────────────────────────────────────────

        public async Task<IEnumerable<MedicineCategory>> GetAllCategoriesAsync()
        {
            return await _context.MedicineCategories
                .OrderBy(c => c.CategoryName)
                .ToListAsync();
        }

        public async Task<MedicineCategory?> GetCategoryByIdAsync(int categoryId)
        {
            return await _context.MedicineCategories
                .Include(c => c.Medicines)
                .FirstOrDefaultAsync(c => c.CategoryId == categoryId);
        }

        public async Task<MedicineCategory?> GetCategoryByNameAsync(string categoryName)
        {
            return await _context.MedicineCategories
                .FirstOrDefaultAsync(c => c.CategoryName == categoryName);
        }

        public async Task AddCategoryAsync(MedicineCategory category)
        {
            await _context.MedicineCategories.AddAsync(category);
        }

        public void UpdateCategory(MedicineCategory category)
        {
            _context.MedicineCategories.Update(category);
        }

        public void RemoveCategory(MedicineCategory category)
        {
            _context.MedicineCategories.Remove(category);
        }

        // ── Medicines ───────────────────────────────────────────────────

        public async Task<Medicine?> GetMedicineWithStockAsync(int medicineId)
        {
            return await _dbSet
                .Include(m => m.Category)
                .Include(m => m.StockBatches)
                .FirstOrDefaultAsync(m => m.MedicineId == medicineId);
        }

        public async Task<IEnumerable<Medicine>> GetByCategoryAsync(int categoryId)
        {
            return await _dbSet
                .Include(m => m.Category)
                .Where(m => m.CategoryId == categoryId)
                .OrderBy(m => m.MedicineName)
                .ToListAsync();
        }

        public async Task<IEnumerable<Medicine>> SearchMedicinesAsync(string searchTerm)
        {
            var term = searchTerm.ToLower();
            return await _dbSet
                .Include(m => m.Category)
                .Where(m => m.MedicineName.ToLower().Contains(term)
                         || (m.GenericName != null && m.GenericName.ToLower().Contains(term))
                         || (m.BrandName != null && m.BrandName.ToLower().Contains(term)))
                .OrderBy(m => m.MedicineName)
                .ToListAsync();
        }

        public async Task<IEnumerable<Medicine>> GetMedicinesRequiringPrescriptionAsync()
        {
            return await _dbSet
                .Where(m => m.RequiresPrescription)
                .OrderBy(m => m.MedicineName)
                .ToListAsync();
        }

        // ── Stock / batches ─────────────────────────────────────────────

        public async Task<IEnumerable<MedicineStock>> GetStockByMedicineAsync(int medicineId)
        {
            return await _context.MedicineStocks
                .Include(s => s.Medicine)
                .Where(s => s.MedicineId == medicineId)
                .OrderBy(s => s.ExpiryDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<MedicineStock>> GetLowStockItemsAsync()
        {
            return await _context.MedicineStocks
                .Include(s => s.Medicine)
                .Where(s => s.QuantityInStock <= s.ReorderLevel)
                .OrderBy(s => s.QuantityInStock)
                .ToListAsync();
        }

        public async Task<IEnumerable<MedicineStock>> GetExpiringStockAsync(DateTime beforeDate)
        {
            return await _context.MedicineStocks
                .Include(s => s.Medicine)
                .Where(s => s.ExpiryDate <= beforeDate && s.QuantityInStock > 0)
                .OrderBy(s => s.ExpiryDate)
                .ToListAsync();
        }

        public async Task AddStockAsync(MedicineStock stock)
        {
            await _context.MedicineStocks.AddAsync(stock);
        }

        public void UpdateStock(MedicineStock stock)
        {
            _context.MedicineStocks.Update(stock);
        }

        // ── Pharmacy orders ─────────────────────────────────────────────

        public async Task<PharmacyOrder?> GetOrderByIdAsync(int orderId)
        {
            return await _context.PharmacyOrders
                .Include(o => o.Patient)
                .FirstOrDefaultAsync(o => o.PharmacyOrderId == orderId);
        }

        public async Task<PharmacyOrder?> GetOrderByCodeAsync(string orderCode)
        {
            return await _context.PharmacyOrders
                .Include(o => o.Patient)
                .FirstOrDefaultAsync(o => o.OrderCode == orderCode);
        }

        public async Task<PharmacyOrder?> GetOrderWithItemsAsync(int orderId)
        {
            return await _context.PharmacyOrders
                .Include(o => o.Patient)
                .Include(o => o.Prescription)
                .Include(o => o.Items)
                    .ThenInclude(i => i.Medicine)
                .Include(o => o.ProcessedByUser)
                .FirstOrDefaultAsync(o => o.PharmacyOrderId == orderId);
        }

        public async Task<IEnumerable<PharmacyOrder>> GetOrdersByPatientAsync(int patientId)
        {
            return await _context.PharmacyOrders
                .Include(o => o.Items)
                    .ThenInclude(i => i.Medicine)
                .Where(o => o.PatientId == patientId)
                .OrderByDescending(o => o.OrderDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<PharmacyOrder>> GetOrdersByStatusAsync(PharmacyOrderStatus status)
        {
            return await _context.PharmacyOrders
                .Include(o => o.Patient)
                .Where(o => o.Status == status)
                .OrderByDescending(o => o.OrderDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<PharmacyOrder>> GetPendingOrdersAsync()
        {
            return await _context.PharmacyOrders
                .Include(o => o.Patient)
                .Include(o => o.Items)
                    .ThenInclude(i => i.Medicine)
                .Where(o => o.Status == PharmacyOrderStatus.Pending || o.Status == PharmacyOrderStatus.Processing)
                .OrderBy(o => o.OrderDate)
                .ToListAsync();
        }

        public async Task AddOrderAsync(PharmacyOrder order)
        {
            await _context.PharmacyOrders.AddAsync(order);
        }

        public void UpdateOrder(PharmacyOrder order)
        {
            _context.PharmacyOrders.Update(order);
        }
    }
}
