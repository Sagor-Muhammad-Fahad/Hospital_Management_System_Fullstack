using HMS.Data.Entities;
using HMS.ViewModels.Billing;

namespace HMS.Interface
{
    /// <summary>
    /// Repository contract for <see cref="Bill"/>, <see cref="BillItem"/>, and <see cref="Payment"/>.
    /// </summary>
    public interface IBillingRepository : IRepository<Bill>
    {
        // ── Bills ───────────────────────────────────────────────────────
        Task<Bill?> GetByCodeAsync(string billCode);
        Task<Bill?> GetWithItemsAsync(int billId);
        Task<Bill?> GetWithPaymentsAsync(int billId);
        Task<Bill?> GetFullBillAsync(int billId);
        Task<IEnumerable<Bill>> GetByPatientAsync(int patientId);
        Task<IEnumerable<Bill>> GetByStatusAsync(BillStatus status);
        Task<IEnumerable<Bill>> GetByDateRangeAsync(DateTime from, DateTime to);
        Task<IEnumerable<Bill>> GetUnpaidBillsAsync();

        // ── Bill items ──────────────────────────────────────────────────
        Task AddBillItemAsync(BillItem item);
        void UpdateBillItem(BillItem item);
        void RemoveBillItem(BillItem item);

        // ── Payments ────────────────────────────────────────────────────
        Task<Payment?> GetPaymentByIdAsync(int paymentId);
        Task<Payment?> GetPaymentByCodeAsync(string paymentCode);
        Task<IEnumerable<Payment>> GetPaymentsByBillAsync(int billId);
        Task<IEnumerable<Payment>> GetPaymentsByDateRangeAsync(DateTime from, DateTime to);
        Task<IEnumerable<Payment>> GetPaymentsByMethodAsync(PaymentMethod method);
        Task AddPaymentAsync(Payment payment);

        // ── Summaries ───────────────────────────────────────────────────
        Task<decimal> GetTotalRevenueAsync(DateTime from, DateTime to);
        Task<decimal> GetTotalOutstandingAsync();

        // ── Aggregate ViewModels ────────────────────────────────────────
        Task<BillingDashboardViewModel> GetDashboardAsync();
        Task<IEnumerable<DailyRevenueViewModel>> GetDailyRevenueAsync(DateTime from, DateTime to);
        Task<IEnumerable<MonthlyRevenueViewModel>> GetMonthlyRevenueAsync(int year);
        Task<IEnumerable<PaymentMethodSummaryViewModel>> GetPaymentMethodSummaryAsync(DateTime from, DateTime to);
        Task<PatientBillingSummaryViewModel?> GetPatientBillingSummaryAsync(int patientId);
        Task<BillDetailsViewModel?> GetBillDetailsAsync(int billId);
        Task<IEnumerable<BillTypeSummaryViewModel>> GetBillTypeSummaryAsync(DateTime from, DateTime to);
    }
}
