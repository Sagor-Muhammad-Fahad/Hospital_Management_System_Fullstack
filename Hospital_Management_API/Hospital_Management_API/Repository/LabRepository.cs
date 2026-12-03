using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Microsoft.EntityFrameworkCore;

namespace HMS.Repository
{
    public class LabRepository : Repository<LabTest>, ILabRepository
    {
        public LabRepository(ApplicationDbContext context) : base(context) { }

        // ── Lab tests (catalog) ─────────────────────────────────────────

        public async Task<LabTest?> GetTestByCodeAsync(string testCode)
        {
            return await _dbSet.FirstOrDefaultAsync(t => t.TestCode == testCode);
        }

        public async Task<IEnumerable<LabTest>> GetActiveTestsAsync()
        {
            return await _dbSet
                .Where(t => t.IsActive)
                .OrderBy(t => t.TestName)
                .ToListAsync();
        }

        public async Task<IEnumerable<LabTest>> GetTestsByCategoryAsync(string category)
        {
            return await _dbSet
                .Where(t => t.Category == category && t.IsActive)
                .OrderBy(t => t.TestName)
                .ToListAsync();
        }

        public async Task<IEnumerable<LabTest>> SearchTestsAsync(string searchTerm)
        {
            var term = searchTerm.ToLower();
            return await _dbSet
                .Where(t => t.TestName.ToLower().Contains(term)
                         || t.TestCode.ToLower().Contains(term)
                         || (t.Category != null && t.Category.ToLower().Contains(term)))
                .OrderBy(t => t.TestName)
                .ToListAsync();
        }

        // ── Lab orders ──────────────────────────────────────────────────

        public async Task<LabOrder?> GetOrderByIdAsync(int labOrderId)
        {
            return await _context.LabOrders
                .Include(o => o.Patient)
                .Include(o => o.Doctor)
                .FirstOrDefaultAsync(o => o.LabOrderId == labOrderId);
        }

        public async Task<LabOrder?> GetOrderByCodeAsync(string labOrderCode)
        {
            return await _context.LabOrders
                .Include(o => o.Patient)
                .Include(o => o.Doctor)
                .FirstOrDefaultAsync(o => o.LabOrderCode == labOrderCode);
        }

        public async Task<LabOrder?> GetOrderWithItemsAsync(int labOrderId)
        {
            return await _context.LabOrders
                .Include(o => o.Patient)
                .Include(o => o.Doctor)
                .Include(o => o.Items)
                    .ThenInclude(i => i.LabTest)
                .FirstOrDefaultAsync(o => o.LabOrderId == labOrderId);
        }

        public async Task<LabOrder?> GetOrderWithResultsAsync(int labOrderId)
        {
            return await _context.LabOrders
                .Include(o => o.Patient)
                .Include(o => o.Doctor)
                .Include(o => o.MedicalRecord)
                .Include(o => o.SampleCollectedByUser)
                .Include(o => o.Items)
                    .ThenInclude(i => i.LabTest)
                .Include(o => o.Results)
                    .ThenInclude(r => r.LabTest)
                .AsSplitQuery()
                .FirstOrDefaultAsync(o => o.LabOrderId == labOrderId);
        }

        public async Task<IEnumerable<LabOrder>> GetOrdersByPatientAsync(int patientId)
        {
            return await _context.LabOrders
                .Include(o => o.Doctor)
                .Include(o => o.Items)
                    .ThenInclude(i => i.LabTest)
                .Include(o => o.Results)
                    .ThenInclude(r => r.LabTest)
                .Where(o => o.PatientId == patientId)
                .OrderByDescending(o => o.OrderDate)
                .AsSplitQuery()
                .ToListAsync();
        }

        public async Task<IEnumerable<LabOrder>> GetOrdersByDoctorAsync(int doctorId)
        {
            return await _context.LabOrders
                .Include(o => o.Patient)
                .Include(o => o.Items)
                    .ThenInclude(i => i.LabTest)
                .Where(o => o.DoctorId == doctorId)
                .OrderByDescending(o => o.OrderDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<LabOrder>> GetOrdersByStatusAsync(LabOrderStatus status)
        {
            return await _context.LabOrders
                .Include(o => o.Patient)
                .Include(o => o.Doctor)
                .Include(o => o.Items)
                    .ThenInclude(i => i.LabTest)
                .Where(o => o.Status == status)
                .OrderByDescending(o => o.OrderDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<LabOrder>> GetPendingOrdersAsync()
        {
            return await _context.LabOrders
                .Include(o => o.Patient)
                .Include(o => o.Doctor)
                .Include(o => o.Items)
                    .ThenInclude(i => i.LabTest)
                .Include(o => o.Results)
                    .ThenInclude(r => r.LabTest)
                .Where(o => o.Status == LabOrderStatus.Ordered
                         || o.Status == LabOrderStatus.SampleCollected
                         || o.Status == LabOrderStatus.InProgress)
                .OrderBy(o => o.OrderDate)
                .AsSplitQuery()
                .ToListAsync();
        }

        public async Task AddOrderAsync(LabOrder order)
        {
            // order.Items এ item থাকলে EF সেগুলোও একসাথে insert করবে
            await _context.LabOrders.AddAsync(order);
        }

        public void UpdateOrder(LabOrder order)
        {
            _context.LabOrders.Update(order);
        }

        // ── Lab order items ─────────────────────────────────────────────

        public async Task<LabOrderItem?> GetItemByIdAsync(int labOrderItemId)
        {
            return await _context.LabOrderItems
                .Include(i => i.LabTest)
                .Include(i => i.LabOrder)
                    .ThenInclude(o => o.Patient)
                .FirstOrDefaultAsync(i => i.LabOrderItemId == labOrderItemId);
        }

        public async Task<IEnumerable<LabOrderItem>> GetItemsByOrderAsync(int labOrderId)
        {
            return await _context.LabOrderItems
                .Include(i => i.LabTest)
                .Where(i => i.LabOrderId == labOrderId)
                .OrderBy(i => i.LabTest.TestName)
                .ToListAsync();
        }

        public async Task<IEnumerable<LabOrderItem>> GetItemsByStatusAsync(string status)
        {
            return await _context.LabOrderItems
                .Include(i => i.LabTest)
                .Include(i => i.LabOrder)
                    .ThenInclude(o => o.Patient)
                .Where(i => i.Status == status)
                .OrderBy(i => i.CreatedAt)
                .ToListAsync();
        }

        /// <summary>
        /// একই order এ একই test দুইবার যোগ হওয়া আটকাতে (UQ_LabOrderItems) insert এর আগে চেক করুন।
        /// </summary>
        public async Task<bool> OrderContainsTestAsync(int labOrderId, int labTestId)
        {
            return await _context.LabOrderItems
                .AnyAsync(i => i.LabOrderId == labOrderId && i.LabTestId == labTestId);
        }

        /// <summary>
        /// Order এর সব item এর Price এর যোগফল (LabOrder.TotalAmount হিসাব করার জন্য)।
        /// </summary>
        public async Task<decimal> GetOrderTotalAsync(int labOrderId)
        {
            return await _context.LabOrderItems
                .Where(i => i.LabOrderId == labOrderId)
                .SumAsync(i => (decimal?)i.Price) ?? 0m;
        }

        public async Task AddItemAsync(LabOrderItem item)
        {
            await _context.LabOrderItems.AddAsync(item);
        }

        public async Task AddItemsAsync(IEnumerable<LabOrderItem> items)
        {
            await _context.LabOrderItems.AddRangeAsync(items);
        }

        public void UpdateItem(LabOrderItem item)
        {
            _context.LabOrderItems.Update(item);
        }

        public void RemoveItem(LabOrderItem item)
        {
            _context.LabOrderItems.Remove(item);
        }

        // ── Lab results ─────────────────────────────────────────────────

        public async Task<LabResult?> GetResultByIdAsync(int labResultId)
        {
            return await _context.LabResults
                .Include(r => r.LabTest)
                .Include(r => r.LabOrder)
                    .ThenInclude(o => o.Patient)
                .Include(r => r.VerifiedByUser)
                .FirstOrDefaultAsync(r => r.LabResultId == labResultId);
        }

        public async Task<IEnumerable<LabResult>> GetResultsByOrderAsync(int labOrderId)
        {
            return await _context.LabResults
                .Include(r => r.LabTest)
                .Where(r => r.LabOrderId == labOrderId)
                .OrderBy(r => r.LabTest.TestName)
                .ToListAsync();
        }

        public async Task<IEnumerable<LabResult>> GetPendingResultsAsync()
        {
            return await _context.LabResults
                .Include(r => r.LabTest)
                .Include(r => r.LabOrder)
                    .ThenInclude(o => o.Patient)
                .Where(r => r.Status == LabResultStatus.Pending)
                .OrderBy(r => r.LabOrder.OrderDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<LabResult>> GetAbnormalResultsAsync()
        {
            return await _context.LabResults
                .Include(r => r.LabTest)
                .Include(r => r.LabOrder)
                    .ThenInclude(o => o.Patient)
                .Where(r => r.IsAbnormal)
                .OrderByDescending(r => r.ResultDate)
                .ToListAsync();
        }

        public async Task AddResultAsync(LabResult result)
        {
            await _context.LabResults.AddAsync(result);
        }

        public void UpdateResult(LabResult result)
        {
            _context.LabResults.Update(result);
        }
    }
}