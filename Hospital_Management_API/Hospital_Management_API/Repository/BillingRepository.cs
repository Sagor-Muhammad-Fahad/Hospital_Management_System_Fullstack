using System.Globalization;
using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using HMS.ViewModels.Billing;
using Microsoft.EntityFrameworkCore;

namespace HMS.Repository
{
    public class BillingRepository : Repository<Bill>, IBillingRepository
    {
        public BillingRepository(ApplicationDbContext context) : base(context) { }

        // ── Bills ───────────────────────────────────────────────────────

        public async Task<Bill?> GetByCodeAsync(string billCode)
        {
            return await _dbSet
                .Include(b => b.Patient)
                .FirstOrDefaultAsync(b => b.BillCode == billCode);
        }

        public async Task<Bill?> GetWithItemsAsync(int billId)
        {
            return await _dbSet
                .Include(b => b.Patient)
                .Include(b => b.Items)
                .Include(b => b.CreatedByUser)
                .FirstOrDefaultAsync(b => b.BillId == billId);
        }

        public async Task<Bill?> GetWithPaymentsAsync(int billId)
        {
            return await _dbSet
                .Include(b => b.Patient)
                .Include(b => b.Payments)
                    .ThenInclude(p => p.ReceivedByUser)
                .FirstOrDefaultAsync(b => b.BillId == billId);
        }

        public async Task<Bill?> GetFullBillAsync(int billId)
        {
            return await _dbSet
                .Include(b => b.Patient)
                .Include(b => b.Items)
                .Include(b => b.Payments)
                    .ThenInclude(p => p.ReceivedByUser)
                .Include(b => b.CreatedByUser)
                .FirstOrDefaultAsync(b => b.BillId == billId);
        }

        public async Task<IEnumerable<Bill>> GetByPatientAsync(int patientId)
        {
            return await _dbSet
                .Include(b => b.Items)
                .Include(b => b.Payments)
                .Where(b => b.PatientId == patientId)
                .OrderByDescending(b => b.BillDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<Bill>> GetByStatusAsync(BillStatus status)
        {
            return await _dbSet
                .Include(b => b.Patient)
                .Where(b => b.Status == status)
                .OrderByDescending(b => b.BillDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<Bill>> GetByDateRangeAsync(DateTime from, DateTime to)
        {
            return await _dbSet
                .Include(b => b.Patient)
                .Include(b => b.Payments)
                .Where(b => b.BillDate.Date >= from.Date && b.BillDate.Date <= to.Date)
                .OrderByDescending(b => b.BillDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<Bill>> GetUnpaidBillsAsync()
        {
            return await _dbSet
                .Include(b => b.Patient)
                .Where(b => b.Status == BillStatus.Unpaid || b.Status == BillStatus.PartiallyPaid)
                .OrderBy(b => b.BillDate)
                .ToListAsync();
        }

        // ── Bill items ──────────────────────────────────────────────────

        public async Task AddBillItemAsync(BillItem item)
        {
            await _context.BillItems.AddAsync(item);
        }

        public void UpdateBillItem(BillItem item)
        {
            _context.BillItems.Update(item);
        }

        public void RemoveBillItem(BillItem item)
        {
            _context.BillItems.Remove(item);
        }

        // ── Payments ────────────────────────────────────────────────────

        public async Task<Payment?> GetPaymentByIdAsync(int paymentId)
        {
            return await _context.Payments
                .Include(p => p.Bill)
                    .ThenInclude(b => b.Patient)
                .Include(p => p.ReceivedByUser)
                .FirstOrDefaultAsync(p => p.PaymentId == paymentId);
        }

        public async Task<Payment?> GetPaymentByCodeAsync(string paymentCode)
        {
            return await _context.Payments
                .Include(p => p.Bill)
                .Include(p => p.ReceivedByUser)
                .FirstOrDefaultAsync(p => p.PaymentCode == paymentCode);
        }

        public async Task<IEnumerable<Payment>> GetPaymentsByBillAsync(int billId)
        {
            return await _context.Payments
                .Include(p => p.ReceivedByUser)
                .Where(p => p.BillId == billId)
                .OrderByDescending(p => p.PaymentDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<Payment>> GetPaymentsByDateRangeAsync(DateTime from, DateTime to)
        {
            return await _context.Payments
                .Include(p => p.Bill)
                    .ThenInclude(b => b.Patient)
                .Include(p => p.ReceivedByUser)
                .Where(p => p.PaymentDate.Date >= from.Date && p.PaymentDate.Date <= to.Date)
                .OrderByDescending(p => p.PaymentDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<Payment>> GetPaymentsByMethodAsync(PaymentMethod method)
        {
            return await _context.Payments
                .Include(p => p.Bill)
                    .ThenInclude(b => b.Patient)
                .Where(p => p.PaymentMethod == method)
                .OrderByDescending(p => p.PaymentDate)
                .ToListAsync();
        }

        public async Task AddPaymentAsync(Payment payment)
        {
            await _context.Payments.AddAsync(payment);
        }

        // ── Summaries ───────────────────────────────────────────────────

        public async Task<decimal> GetTotalRevenueAsync(DateTime from, DateTime to)
        {
            return await _context.Payments
                .Where(p => p.Status == PaymentStatus.Success
                         && p.PaymentDate.Date >= from.Date
                         && p.PaymentDate.Date <= to.Date)
                .SumAsync(p => p.Amount);
        }

        public async Task<decimal> GetTotalOutstandingAsync()
        {
            return await _dbSet
                .Where(b => b.Status == BillStatus.Unpaid || b.Status == BillStatus.PartiallyPaid)
                .SumAsync(b => b.DueAmount);
        }

        // ═════════════════════════════════════════════════════════════════
        //  AGGREGATE VIEWMODEL METHODS
        // ═════════════════════════════════════════════════════════════════

        // ── 1. Dashboard ────────────────────────────────────────────────

        public async Task<BillingDashboardViewModel> GetDashboardAsync()
        {
            var today = DateTime.Today;
            var monthStart = new DateTime(today.Year, today.Month, 1);
            var yearStart = new DateTime(today.Year, 1, 1);

            var dashboard = new BillingDashboardViewModel
            {
                TodaysRevenue = await GetTotalRevenueAsync(today, today),
                ThisMonthRevenue = await GetTotalRevenueAsync(monthStart, today),
                ThisYearRevenue = await GetTotalRevenueAsync(yearStart, today),
                TotalOutstanding = await GetTotalOutstandingAsync(),

                UnpaidBillCount = await _dbSet.CountAsync(b => b.Status == BillStatus.Unpaid),
                PartiallyPaidBillCount = await _dbSet.CountAsync(b => b.Status == BillStatus.PartiallyPaid),

                TodaysBillsCreated = await _dbSet.CountAsync(b => b.BillDate.Date == today),
                TodaysPaymentsReceived = await _context.Payments
                    .CountAsync(p => p.PaymentDate.Date == today && p.Status == PaymentStatus.Success),
                TodaysDiscountGiven = await _dbSet
                    .Where(b => b.BillDate.Date == today)
                    .SumAsync(b => b.DiscountAmount),

                PaymentMethodBreakdown = (await GetPaymentMethodSummaryAsync(monthStart, today)).ToList(),
                BillTypeBreakdown = (await GetBillTypeSummaryAsync(monthStart, today)).ToList()
            };

            return dashboard;
        }

        // ── 2. Daily revenue ────────────────────────────────────────────

        public async Task<IEnumerable<DailyRevenueViewModel>> GetDailyRevenueAsync(DateTime from, DateTime to)
        {
            var bills = await _dbSet
                .Where(b => b.BillDate.Date >= from.Date && b.BillDate.Date <= to.Date)
                .ToListAsync();

            var payments = await _context.Payments
                .Where(p => p.Status == PaymentStatus.Success
                         && p.PaymentDate.Date >= from.Date
                         && p.PaymentDate.Date <= to.Date)
                .ToListAsync();

            // Generate all dates in range, even if there's no data
            var result = new List<DailyRevenueViewModel>();
            for (var date = from.Date; date <= to.Date; date = date.AddDays(1))
            {
                var dayBills = bills.Where(b => b.BillDate.Date == date).ToList();
                var dayPayments = payments.Where(p => p.PaymentDate.Date == date).ToList();

                result.Add(new DailyRevenueViewModel
                {
                    Date = date,
                    TotalBilled = dayBills.Sum(b => b.TotalAmount),
                    TotalCollected = dayPayments.Sum(p => p.Amount),
                    TotalDiscount = dayBills.Sum(b => b.DiscountAmount),
                    TotalOutstanding = dayBills.Sum(b => b.DueAmount),
                    BillCount = dayBills.Count,
                    PaymentCount = dayPayments.Count
                });
            }

            return result;
        }

        // ── 3. Monthly revenue ──────────────────────────────────────────

        public async Task<IEnumerable<MonthlyRevenueViewModel>> GetMonthlyRevenueAsync(int year)
        {
            var yearStart = new DateTime(year, 1, 1);
            var yearEnd = new DateTime(year, 12, 31);

            var bills = await _dbSet
                .Where(b => b.BillDate.Date >= yearStart && b.BillDate.Date <= yearEnd)
                .ToListAsync();

            var payments = await _context.Payments
                .Where(p => p.Status == PaymentStatus.Success
                         && p.PaymentDate.Date >= yearStart
                         && p.PaymentDate.Date <= yearEnd)
                .ToListAsync();

            var result = new List<MonthlyRevenueViewModel>();
            for (int month = 1; month <= 12; month++)
            {
                var monthBills = bills.Where(b => b.BillDate.Month == month).ToList();
                var monthPayments = payments.Where(p => p.PaymentDate.Month == month).ToList();

                result.Add(new MonthlyRevenueViewModel
                {
                    Year = year,
                    Month = month,
                    MonthName = CultureInfo.CurrentCulture.DateTimeFormat.GetMonthName(month),
                    TotalBilled = monthBills.Sum(b => b.TotalAmount),
                    TotalCollected = monthPayments.Sum(p => p.Amount),
                    TotalDiscount = monthBills.Sum(b => b.DiscountAmount),
                    TotalOutstanding = monthBills.Sum(b => b.DueAmount),
                    BillCount = monthBills.Count,
                    PaymentCount = monthPayments.Count
                });
            }

            return result;
        }

        // ── 4. Payment method summary ───────────────────────────────────

        public async Task<IEnumerable<PaymentMethodSummaryViewModel>> GetPaymentMethodSummaryAsync(DateTime from, DateTime to)
        {
            var payments = await _context.Payments
                .Where(p => p.Status == PaymentStatus.Success
                         && p.PaymentDate.Date >= from.Date
                         && p.PaymentDate.Date <= to.Date)
                .ToListAsync();

            var totalAmount = payments.Sum(p => p.Amount);

            return payments
                .GroupBy(p => p.PaymentMethod)
                .Select(g => new PaymentMethodSummaryViewModel
                {
                    PaymentMethod = g.Key.ToString(),
                    TransactionCount = g.Count(),
                    TotalAmount = g.Sum(p => p.Amount),
                    Percentage = totalAmount > 0
                        ? Math.Round(g.Sum(p => p.Amount) / totalAmount * 100, 2)
                        : 0
                })
                .OrderByDescending(x => x.TotalAmount)
                .ToList();
        }

        // ── 5. Patient billing summary ──────────────────────────────────

        public async Task<PatientBillingSummaryViewModel?> GetPatientBillingSummaryAsync(int patientId)
        {
            var patient = await _context.Patients
                .FirstOrDefaultAsync(p => p.PatientId == patientId);

            if (patient == null) return null;

            var bills = await _dbSet
                .Include(b => b.Payments)
                .Where(b => b.PatientId == patientId)
                .ToListAsync();

            var allPayments = bills.SelectMany(b => b.Payments).ToList();
            var totalBilled = bills.Sum(b => b.TotalAmount);

            return new PatientBillingSummaryViewModel
            {
                PatientId = patient.PatientId,
                PatientCode = patient.PatientCode,
                PatientName = $"{patient.FirstName} {patient.LastName}",
                PhoneNumber = patient.PhoneNumber,

                TotalBills = bills.Count,
                TotalBilled = totalBilled,
                TotalPaid = bills.Sum(b => b.PaidAmount),
                TotalDiscount = bills.Sum(b => b.DiscountAmount),
                TotalDue = bills.Sum(b => b.DueAmount),

                LastBillDate = bills.OrderByDescending(b => b.BillDate).FirstOrDefault()?.BillDate,
                LastPaymentDate = allPayments
                    .Where(p => p.Status == PaymentStatus.Success)
                    .OrderByDescending(p => p.PaymentDate)
                    .FirstOrDefault()?.PaymentDate,

                BillTypeBreakdown = bills
                    .GroupBy(b => b.BillType)
                    .Select(g => new BillTypeSummaryViewModel
                    {
                        BillType = g.Key.ToString(),
                        BillCount = g.Count(),
                        TotalBilled = g.Sum(b => b.TotalAmount),
                        TotalCollected = g.Sum(b => b.PaidAmount),
                        TotalOutstanding = g.Sum(b => b.DueAmount),
                        Percentage = totalBilled > 0
                            ? Math.Round(g.Sum(b => b.TotalAmount) / totalBilled * 100, 2)
                            : 0
                    })
                    .OrderByDescending(x => x.TotalBilled)
                    .ToList()
            };
        }

        // ── 6. Bill details (flattened) ─────────────────────────────────

        public async Task<BillDetailsViewModel?> GetBillDetailsAsync(int billId)
        {
            var bill = await _dbSet
                .Include(b => b.Patient)
                .Include(b => b.Items)
                .Include(b => b.Payments)
                    .ThenInclude(p => p.ReceivedByUser)
                .Include(b => b.CreatedByUser)
                .FirstOrDefaultAsync(b => b.BillId == billId);

            if (bill == null) return null;

            return new BillDetailsViewModel
            {
                BillId = bill.BillId,
                BillCode = bill.BillCode,
                BillDate = bill.BillDate,
                BillType = bill.BillType.ToString(),
                Status = bill.Status.ToString(),

                PatientId = bill.PatientId,
                PatientCode = bill.Patient.PatientCode,
                PatientName = $"{bill.Patient.FirstName} {bill.Patient.LastName}",
                PatientPhone = bill.Patient.PhoneNumber,

                SubTotal = bill.SubTotal,
                DiscountAmount = bill.DiscountAmount,
                DiscountReason = bill.DiscountReason,
                VatAmount = bill.VatAmount,
                TotalAmount = bill.TotalAmount,
                PaidAmount = bill.PaidAmount,
                DueAmount = bill.DueAmount,

                CreatedByUser = bill.CreatedByUser?.UserName ?? "System",
                CreatedAt = bill.CreatedAt,

                Items = bill.Items.Select(i => new BillItemViewModel
                {
                    BillItemId = i.BillItemId,
                    ItemDescription = i.ItemDescription,
                    ItemType = i.ItemType.ToString(),
                    Quantity = i.Quantity,
                    UnitPrice = i.UnitPrice,
                    Amount = i.Amount
                }).ToList(),

                Payments = bill.Payments.Select(p => new PaymentViewModel
                {
                    PaymentId = p.PaymentId,
                    PaymentCode = p.PaymentCode,
                    PaymentDate = p.PaymentDate,
                    Amount = p.Amount,
                    PaymentMethod = p.PaymentMethod.ToString(),
                    TransactionReference = p.TransactionReference,
                    MFSAccountNumber = p.MFSAccountNumber,
                    Status = p.Status.ToString(),
                    ReceivedBy = p.ReceivedByUser?.UserName ?? "System",
                    Notes = p.Notes
                }).OrderByDescending(p => p.PaymentDate).ToList()
            };
        }

        // ── 7. Bill type summary ────────────────────────────────────────

        public async Task<IEnumerable<BillTypeSummaryViewModel>> GetBillTypeSummaryAsync(DateTime from, DateTime to)
        {
            var bills = await _dbSet
                .Include(b => b.Payments)
                .Where(b => b.BillDate.Date >= from.Date && b.BillDate.Date <= to.Date)
                .ToListAsync();

            var totalBilled = bills.Sum(b => b.TotalAmount);

            return bills
                .GroupBy(b => b.BillType)
                .Select(g => new BillTypeSummaryViewModel
                {
                    BillType = g.Key.ToString(),
                    BillCount = g.Count(),
                    TotalBilled = g.Sum(b => b.TotalAmount),
                    TotalCollected = g.Sum(b => b.PaidAmount),
                    TotalOutstanding = g.Sum(b => b.DueAmount),
                    Percentage = totalBilled > 0
                        ? Math.Round(g.Sum(b => b.TotalAmount) / totalBilled * 100, 2)
                        : 0
                })
                .OrderByDescending(x => x.TotalBilled)
                .ToList();
        }
    }
}

