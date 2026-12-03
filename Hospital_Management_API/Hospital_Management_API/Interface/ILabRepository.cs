
using HMS.Data.Entities;

namespace HMS.Interface
{
    /// <summary>
    /// Repository contract for <see cref="LabTest"/>, <see cref="LabOrder"/>,
    /// <see cref="LabOrderItem"/>, and <see cref="LabResult"/>.
    /// </summary>
    public interface ILabRepository : IRepository<LabTest>
    {
        // ── Lab tests (catalog) ─────────────────────────────────────────
        Task<LabTest?> GetTestByCodeAsync(string testCode);
        Task<IEnumerable<LabTest>> GetActiveTestsAsync();
        Task<IEnumerable<LabTest>> GetTestsByCategoryAsync(string category);
        Task<IEnumerable<LabTest>> SearchTestsAsync(string searchTerm);

        // ── Lab orders ──────────────────────────────────────────────────
        Task<LabOrder?> GetOrderByIdAsync(int labOrderId);
        Task<LabOrder?> GetOrderByCodeAsync(string labOrderCode);
        Task<LabOrder?> GetOrderWithItemsAsync(int labOrderId);
        Task<LabOrder?> GetOrderWithResultsAsync(int labOrderId);
        Task<IEnumerable<LabOrder>> GetOrdersByPatientAsync(int patientId);
        Task<IEnumerable<LabOrder>> GetOrdersByDoctorAsync(int doctorId);
        Task<IEnumerable<LabOrder>> GetOrdersByStatusAsync(LabOrderStatus status);
        Task<IEnumerable<LabOrder>> GetPendingOrdersAsync();
        Task AddOrderAsync(LabOrder order);
        void UpdateOrder(LabOrder order);

        // ── Lab order items ─────────────────────────────────────────────
        Task<LabOrderItem?> GetItemByIdAsync(int labOrderItemId);
        Task<IEnumerable<LabOrderItem>> GetItemsByOrderAsync(int labOrderId);
        Task<IEnumerable<LabOrderItem>> GetItemsByStatusAsync(string status);
        Task<bool> OrderContainsTestAsync(int labOrderId, int labTestId);
        Task<decimal> GetOrderTotalAsync(int labOrderId);
        Task AddItemAsync(LabOrderItem item);
        Task AddItemsAsync(IEnumerable<LabOrderItem> items);
        void UpdateItem(LabOrderItem item);
        void RemoveItem(LabOrderItem item);

        // ── Lab results ─────────────────────────────────────────────────
        Task<LabResult?> GetResultByIdAsync(int labResultId);
        Task<IEnumerable<LabResult>> GetResultsByOrderAsync(int labOrderId);
        Task<IEnumerable<LabResult>> GetPendingResultsAsync();
        Task<IEnumerable<LabResult>> GetAbnormalResultsAsync();
        Task AddResultAsync(LabResult result);
        void UpdateResult(LabResult result);
    }
}
