using HMS.Data.Entities;

namespace HMS.ViewModels.Billing
{
    // ═══════════════════════════════════════════════════════════════════
    //  1. Dashboard — the top-level "at a glance" summary
    // ═══════════════════════════════════════════════════════════════════

    public class BillingDashboardViewModel
    {
        // Revenue
        public decimal TodaysRevenue { get; set; }
        public decimal ThisMonthRevenue { get; set; }
        public decimal ThisYearRevenue { get; set; }

        // Outstanding
        public decimal TotalOutstanding { get; set; }
        public int UnpaidBillCount { get; set; }
        public int PartiallyPaidBillCount { get; set; }

        // Today's activity
        public int TodaysBillsCreated { get; set; }
        public int TodaysPaymentsReceived { get; set; }
        public decimal TodaysDiscountGiven { get; set; }

        // Breakdowns
        public List<PaymentMethodSummaryViewModel> PaymentMethodBreakdown { get; set; } = new();
        public List<BillTypeSummaryViewModel> BillTypeBreakdown { get; set; } = new();
    }

    // ═══════════════════════════════════════════════════════════════════
    //  2. Daily revenue — one row per day (for line / bar charts)
    // ═══════════════════════════════════════════════════════════════════

    public class DailyRevenueViewModel
    {
        public DateTime Date { get; set; }
        public decimal TotalBilled { get; set; }
        public decimal TotalCollected { get; set; }
        public decimal TotalDiscount { get; set; }
        public decimal TotalOutstanding { get; set; }
        public int BillCount { get; set; }
        public int PaymentCount { get; set; }
    }

    // ═══════════════════════════════════════════════════════════════════
    //  3. Monthly revenue — one row per month (for trend charts)
    // ═══════════════════════════════════════════════════════════════════

    public class MonthlyRevenueViewModel
    {
        public int Year { get; set; }
        public int Month { get; set; }
        public string MonthName { get; set; } = string.Empty;
        public decimal TotalBilled { get; set; }
        public decimal TotalCollected { get; set; }
        public decimal TotalDiscount { get; set; }
        public decimal TotalOutstanding { get; set; }
        public int BillCount { get; set; }
        public int PaymentCount { get; set; }
    }

    // ═══════════════════════════════════════════════════════════════════
    //  4. Payment method summary — Cash, bKash, Nagad, Card, etc.
    // ═══════════════════════════════════════════════════════════════════

    public class PaymentMethodSummaryViewModel
    {
        public string PaymentMethod { get; set; } = string.Empty;
        public int TransactionCount { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal Percentage { get; set; }
    }

    // ═══════════════════════════════════════════════════════════════════
    //  5. Patient billing summary — per-patient aggregate
    // ═══════════════════════════════════════════════════════════════════

    public class PatientBillingSummaryViewModel
    {
        public int PatientId { get; set; }
        public string PatientCode { get; set; } = string.Empty;
        public string PatientName { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;

        public int TotalBills { get; set; }
        public decimal TotalBilled { get; set; }
        public decimal TotalPaid { get; set; }
        public decimal TotalDiscount { get; set; }
        public decimal TotalDue { get; set; }

        public DateTime? LastBillDate { get; set; }
        public DateTime? LastPaymentDate { get; set; }

        public List<BillTypeSummaryViewModel> BillTypeBreakdown { get; set; } = new();
    }

    // ═══════════════════════════════════════════════════════════════════
    //  6. Bill details — a single bill flattened for display
    // ═══════════════════════════════════════════════════════════════════

    public class BillDetailsViewModel
    {
        // Bill header
        public int BillId { get; set; }
        public string BillCode { get; set; } = string.Empty;
        public DateTime BillDate { get; set; }
        public string BillType { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;

        // Patient info
        public int PatientId { get; set; }
        public string PatientCode { get; set; } = string.Empty;
        public string PatientName { get; set; } = string.Empty;
        public string PatientPhone { get; set; } = string.Empty;

        // Financial summary
        public decimal SubTotal { get; set; }
        public decimal DiscountAmount { get; set; }
        public string? DiscountReason { get; set; }
        public decimal VatAmount { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal PaidAmount { get; set; }
        public decimal DueAmount { get; set; }

        // Created by
        public string CreatedByUser { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }

        // Line items
        public List<BillItemViewModel> Items { get; set; } = new();

        // Payment history
        public List<PaymentViewModel> Payments { get; set; } = new();
    }

    public class BillItemViewModel
    {
        public int BillItemId { get; set; }
        public string ItemDescription { get; set; } = string.Empty;
        public string ItemType { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal Amount { get; set; }
    }

    public class PaymentViewModel
    {
        public int PaymentId { get; set; }
        public string PaymentCode { get; set; } = string.Empty;
        public DateTime PaymentDate { get; set; }
        public decimal Amount { get; set; }
        public string PaymentMethod { get; set; } = string.Empty;
        public string? TransactionReference { get; set; }
        public string? MFSAccountNumber { get; set; }
        public string Status { get; set; } = string.Empty;
        public string ReceivedBy { get; set; } = string.Empty;
        public string? Notes { get; set; }
    }

    // ═══════════════════════════════════════════════════════════════════
    //  7. Bill type summary — Appointment vs Lab vs Pharmacy vs Admission
    // ═══════════════════════════════════════════════════════════════════

    public class BillTypeSummaryViewModel
    {
        public string BillType { get; set; } = string.Empty;
        public int BillCount { get; set; }
        public decimal TotalBilled { get; set; }
        public decimal TotalCollected { get; set; }
        public decimal TotalOutstanding { get; set; }
        public decimal Percentage { get; set; }
    }
}
