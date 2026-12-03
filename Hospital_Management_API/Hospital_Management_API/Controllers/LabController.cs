using System.Collections.Concurrent;
using System.Data;
using System.Globalization;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Dapper;
using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using HMS.Repository;
using Hospital_Management_API.Models.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace HMS.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class LabController : ControllerBase
    {
        private readonly ILabRepository _labRepo;
        private readonly IAuditLogRepository _auditLogRepo;
        private readonly ApplicationDbContext _context;
        private readonly IWebHostEnvironment _env;
        private readonly IConfiguration _configuration;
        private readonly string _connectionString;

        // Sliding-window rate limiter for Online Report verification attempts (per user/IP)
        private static readonly ConcurrentDictionary<string, List<DateTime>> _verificationAttempts = new();
        private const int MaxVerificationAttempts = 10;
        private static readonly TimeSpan RateLimitWindow = TimeSpan.FromMinutes(5);
        private static readonly TimeSpan VerificationTokenLifetime = TimeSpan.FromMinutes(15);

        private const string GenericVerificationErrorMessage =
            "Unable to verify patient details. Please check your UHID and registered mobile number, and ensure this patient record is linked to your account.";

        public LabController(
            ILabRepository labRepo,
            IAuditLogRepository auditLogRepo,
            ApplicationDbContext context,
            IWebHostEnvironment env,
            IConfiguration configuration)
        {
            _labRepo = labRepo;
            _auditLogRepo = auditLogRepo;
            _context = context;
            _env = env;
            _configuration = configuration;
            _connectionString = configuration.GetConnectionString("con")!;
        }

        // ═════════════════════════════════════════════════════════════════
        //  LAB TESTS (Catalog)
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/lab/tests ──────────────────────────────────────────
        [HttpGet("tests")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAllTests()
        {
            using var connection = new SqlConnection(_connectionString);
            var tests = await connection.QueryAsync(
                "sp_GetAllLabTests",
                commandType: CommandType.StoredProcedure);
            return Ok(tests);
        }

        // ── GET /api/lab/tests/{id} ─────────────────────────────────────
        [HttpGet("tests/{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetTestById(int id)
        {
            var test = await _labRepo.GetByIdAsync(id);
            if (test == null)
                return NotFound(new { Message = "Lab test not found." });
            return Ok(test);
        }

        // ── GET /api/lab/tests/search?term=xxx ──────────────────────────
        [HttpGet("tests/search")]
        [AllowAnonymous]
        public async Task<IActionResult> SearchTests([FromQuery] string term)
        {
            if (string.IsNullOrWhiteSpace(term))
                return BadRequest(new { Message = "Search term is required." });

            var tests = await _labRepo.SearchTestsAsync(term);
            return Ok(tests);
        }

        // ── GET /api/lab/tests/category/{category} ──────────────────────
        [HttpGet("tests/category/{category}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetTestsByCategory(string category)
        {
            var tests = await _labRepo.GetTestsByCategoryAsync(category);
            return Ok(tests);
        }

        // ── POST /api/lab/tests ─────────────────────────────────────────
        [HttpPost("tests")]
        [Authorize(Roles = "Admin,LabTechnician")]
        public async Task<IActionResult> CreateTest([FromBody] CreateLabTestDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var existing = await _labRepo.GetTestByCodeAsync(dto.TestCode);
            if (existing != null)
                return BadRequest(new { Message = "Test code already exists." });

            var test = new LabTest
            {
                TestName = dto.TestName,
                TestCode = dto.TestCode,
                Category = dto.Category,
                SampleType = dto.SampleType,
                Price = dto.Price,
                NormalRangeMin = dto.NormalRangeMin,
                NormalRangeMax = dto.NormalRangeMax,
                Unit = dto.Unit,
                TurnaroundTimeHours = dto.TurnaroundTimeHours,
                IsActive = true
            };

            await _labRepo.AddAsync(test);
            await _labRepo.SaveChangesAsync();

            return CreatedAtAction(nameof(GetTestById), new { id = test.LabTestId },
                new { test.LabTestId, Message = "Lab test created successfully." });
        }

        // ── PUT /api/lab/tests/{id} ─────────────────────────────────────
        [HttpPut("tests/{id}")]
        [Authorize(Roles = "Admin,LabTechnician")]
        public async Task<IActionResult> UpdateTest(int id, [FromBody] UpdateLabTestDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var test = await _labRepo.GetByIdAsync(id);
            if (test == null)
                return NotFound(new { Message = "Lab test not found." });

            test.TestName = dto.TestName;
            test.Category = dto.Category;
            test.SampleType = dto.SampleType;
            test.Price = dto.Price;
            test.NormalRangeMin = dto.NormalRangeMin;
            test.NormalRangeMax = dto.NormalRangeMax;
            test.Unit = dto.Unit;
            test.TurnaroundTimeHours = dto.TurnaroundTimeHours;
            test.IsActive = dto.IsActive;

            _labRepo.Update(test);
            await _labRepo.SaveChangesAsync();

            return Ok(new { Message = "Lab test updated successfully." });
        }

        // ═════════════════════════════════════════════════════════════════
        //  LAB ORDERS
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/lab/orders/pending ──────────────────────────────────
        [HttpGet("orders/pending")]
        [Authorize(Roles = "Admin,Doctor,LabTechnician")]
        public async Task<IActionResult> GetPendingOrders()
        {
            using var connection = new SqlConnection(_connectionString);
            var orders = await connection.QueryAsync(
                "sp_GetPendingLabOrders",
                commandType: CommandType.StoredProcedure);
            return Ok(orders);
        }

        // ── GET /api/lab/orders/{id} ────────────────────────────────────
        [HttpGet("orders/{id}")]
        [Authorize(Roles = "Admin,Doctor,LabTechnician,Patient,User")]
        public async Task<IActionResult> GetOrderById(int id)
        {
            if (!IsStaffUser())
            {
                var orderEntity = await _labRepo.GetOrderByIdAsync(id);
                if (orderEntity == null)
                    return NotFound(new { Message = "Lab order not found." });

                var userId = GetCurrentUserId();
                if (!userId.HasValue || !await IsUserAuthorizedForPatientAsync(userId.Value, orderEntity.Patient))
                    return Forbid();
            }

            using var connection = new SqlConnection(_connectionString);
            using var multi = await connection.QueryMultipleAsync(
                "sp_GetLabOrderWithResults",
                new { LabOrderId = id },
                commandType: CommandType.StoredProcedure);

            var order = await multi.ReadFirstOrDefaultAsync();
            if (order == null)
                return NotFound(new { Message = "Lab order not found." });

            var items = await multi.ReadAsync();
            var results = await multi.ReadAsync();

            return Ok(new { Order = order, Items = items, Results = results });
        }

        // ── GET /api/lab/orders/patient/{patientId} ─────────────────────
        [HttpGet("orders/patient/{patientId}")]
        [Authorize(Roles = "Admin,Doctor,LabTechnician,Patient,User")]
        public async Task<IActionResult> GetOrdersByPatient(int patientId)
        {
            if (!IsStaffUser())
            {
                var patient = await _context.Patients.FirstOrDefaultAsync(p => p.PatientId == patientId);
                var userId = GetCurrentUserId();
                if (patient == null || !userId.HasValue || !await IsUserAuthorizedForPatientAsync(userId.Value, patient))
                    return Forbid();
            }

            var orders = await _labRepo.GetOrdersByPatientAsync(patientId);
            return Ok(orders);
        }

        // ── GET /api/lab/orders/doctor/{doctorId} ───────────────────────
        [HttpGet("orders/doctor/{doctorId}")]
        [Authorize(Roles = "Admin,Doctor")]
        public async Task<IActionResult> GetOrdersByDoctor(int doctorId)
        {
            var orders = await _labRepo.GetOrdersByDoctorAsync(doctorId);
            return Ok(orders);
        }

        // ── GET /api/lab/orders/status/{status} ─────────────────────────
        [HttpGet("orders/status/{status}")]
        [Authorize(Roles = "Admin,Doctor,LabTechnician")]
        public async Task<IActionResult> GetOrdersByStatus(string status)
        {
            using var connection = new SqlConnection(_connectionString);
            var orders = await connection.QueryAsync(
                @"SELECT lo.LabOrderId, lo.LabOrderCode, lo.PatientId,
                         p.FirstName + ' ' + p.LastName AS PatientName, p.PatientCode,
                         lo.DoctorId, d.FirstName + ' ' + d.LastName AS DoctorName,
                         lo.OrderDate, lo.Status, lo.TotalAmount, lo.IsPaid,
                         lo.SampleCollectedAt, lo.SampleCollectedBy
                  FROM LabOrders lo
                  INNER JOIN Patients p ON lo.PatientId = p.PatientId
                  INNER JOIN Doctors d ON lo.DoctorId = d.DoctorId
                  WHERE lo.Status = @Status
                  ORDER BY lo.OrderDate DESC",
                new { Status = status });
            return Ok(orders);
        }

        // ── POST /api/lab/orders ────────────────────────────────────────
        [HttpPost("orders")]
        [Authorize(Roles = "Doctor,Admin")]
        public async Task<IActionResult> CreateOrder([FromBody] CreateLabOrderDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            if (dto.TestIds == null || !dto.TestIds.Any())
                return BadRequest(new { Message = "At least one test is required." });

            var order = new LabOrder
            {
                LabOrderCode = dto.LabOrderCode,
                PatientId = dto.PatientId,
                DoctorId = dto.DoctorId,
                MedicalRecordId = dto.MedicalRecordId,
                OrderDate = DateTime.Now,
                Status = LabOrderStatus.Ordered
            };

            decimal totalAmount = 0;
            var items = new List<LabOrderItem>();

            foreach (var testId in dto.TestIds)
            {
                var test = await _labRepo.GetByIdAsync(testId);
                if (test == null)
                    return BadRequest(new { Message = $"Lab test with ID {testId} not found." });

                items.Add(new LabOrderItem
                {
                    LabTestId = testId,
                    Price = test.Price,
                    Status = "Pending",
                    CreatedAt = DateTime.Now
                });
                totalAmount += test.Price;
            }

            order.TotalAmount = totalAmount;
            order.Items = items;

            await _labRepo.AddOrderAsync(order);
            await _labRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Create", "LabOrder", order.LabOrderId.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return CreatedAtAction(nameof(GetOrderById), new { id = order.LabOrderId },
                new { order.LabOrderId, order.LabOrderCode, order.TotalAmount, Message = "Lab order created successfully." });
        }

        // ── PUT /api/lab/orders/{id}/status ─────────────────────────────
        [HttpPut("orders/{id}/status")]
        [Authorize(Roles = "Admin,LabTechnician")]
        public async Task<IActionResult> UpdateOrderStatus(int id, [FromBody] UpdateLabOrderStatusDto dto)
        {
            var order = await _labRepo.GetOrderByIdAsync(id);
            if (order == null)
                return NotFound(new { Message = "Lab order not found." });

            order.Status = dto.Status;

            if (dto.Status == LabOrderStatus.SampleCollected)
            {
                order.SampleCollectedAt = DateTime.Now;
                order.SampleCollectedByUserId = GetCurrentUserId();
                order.SampleCollectedBy = User.FindFirstValue(ClaimTypes.Name) ?? GetCurrentUserId()?.ToString();
            }

            _labRepo.UpdateOrder(order);
            await _labRepo.SaveChangesAsync();

            return Ok(new { Message = $"Lab order status updated to {dto.Status}." });
        }

        // ── PUT /api/lab/orders/{id}/payment ────────────────────────────
        [HttpPut("orders/{id}/payment")]
        [Authorize(Roles = "Admin,Receptionist,Accountant,LabTechnician")]
        public async Task<IActionResult> MarkOrderPaid(int id)
        {
            var order = await _labRepo.GetOrderByIdAsync(id);
            if (order == null)
                return NotFound(new { Message = "Lab order not found." });

            order.IsPaid = true;
            _labRepo.UpdateOrder(order);
            await _labRepo.SaveChangesAsync();

            return Ok(new { Message = "Lab order marked as paid." });
        }

        // ═════════════════════════════════════════════════════════════════
        //  LAB RESULTS
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/lab/results/pending ─────────────────────────────────
        [HttpGet("results/pending")]
        [Authorize(Roles = "Admin,LabTechnician")]
        public async Task<IActionResult> GetPendingResults()
        {
            var results = await _labRepo.GetPendingResultsAsync();
            return Ok(results);
        }

        // ── GET /api/lab/results/abnormal ───────────────────────────────
        [HttpGet("results/abnormal")]
        [Authorize(Roles = "Admin,Doctor,LabTechnician")]
        public async Task<IActionResult> GetAbnormalResults()
        {
            var results = await _labRepo.GetAbnormalResultsAsync();
            return Ok(results);
        }

        // ── GET /api/lab/results/{id} ───────────────────────────────────
        [HttpGet("results/{id}")]
        [Authorize(Roles = "Admin,Doctor,LabTechnician,Patient,User")]
        public async Task<IActionResult> GetResultById(int id)
        {
            var result = await _labRepo.GetResultByIdAsync(id);
            if (result == null)
                return NotFound(new { Message = "Lab result not found." });

            if (!IsStaffUser())
            {
                var userId = GetCurrentUserId();
                if (!userId.HasValue || result.LabOrder?.Patient == null ||
                    !await IsUserAuthorizedForPatientAsync(userId.Value, result.LabOrder.Patient))
                {
                    return Forbid();
                }
            }

            return Ok(result);
        }

        // ── GET /api/lab/results/order/{labOrderId} ─────────────────────
        [HttpGet("results/order/{labOrderId}")]
        [Authorize(Roles = "Admin,Doctor,LabTechnician,Patient,User")]
        public async Task<IActionResult> GetResultsByOrder(int labOrderId)
        {
            if (!IsStaffUser())
            {
                var order = await _labRepo.GetOrderByIdAsync(labOrderId);
                var userId = GetCurrentUserId();
                if (order == null || !userId.HasValue || !await IsUserAuthorizedForPatientAsync(userId.Value, order.Patient))
                    return Forbid();
            }

            var results = await _labRepo.GetResultsByOrderAsync(labOrderId);
            return Ok(results);
        }

        // ── POST /api/lab/results ───────────────────────────────────────
        [HttpPost("results")]
        [Authorize(Roles = "Admin,LabTechnician")]
        public async Task<IActionResult> CreateResult([FromBody] CreateLabResultDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var labResult = new LabResult
            {
                LabOrderId = dto.LabOrderId,
                LabTestId = dto.LabTestId,
                ResultValue = dto.ResultValue,
                ResultNotes = dto.ResultNotes,
                IsAbnormal = dto.IsAbnormal,
                Status = LabResultStatus.Pending,
                ResultDate = DateTime.Now
            };

            await _labRepo.AddResultAsync(labResult);
            await _labRepo.SaveChangesAsync();

            // Update order item status
            var items = await _labRepo.GetItemsByOrderAsync(dto.LabOrderId);
            var item = items.FirstOrDefault(i => i.LabTestId == dto.LabTestId);
            if (item != null)
            {
                item.Status = "Completed";
                _labRepo.UpdateItem(item);
                await _labRepo.SaveChangesAsync();
            }

            // Check if all items complete, then update order status
            var allItems = await _labRepo.GetItemsByOrderAsync(dto.LabOrderId);
            if (allItems.All(i => i.Status == "Completed"))
            {
                var order = await _labRepo.GetOrderByIdAsync(dto.LabOrderId);
                if (order != null)
                {
                    order.Status = LabOrderStatus.Completed;
                    _labRepo.UpdateOrder(order);
                    await _labRepo.SaveChangesAsync();
                }
            }

            return Ok(new { labResult.LabResultId, Message = "Lab result recorded successfully." });
        }

        // ── PUT /api/lab/results/{id}/verify ────────────────────────────
        [HttpPut("results/{id}/verify")]
        [Authorize(Roles = "Admin,LabTechnician")]
        public async Task<IActionResult> VerifyResult(int id)
        {
            var result = await _labRepo.GetResultByIdAsync(id);
            if (result == null)
                return NotFound(new { Message = "Lab result not found." });

            result.Status = LabResultStatus.Verified;
            result.VerifiedByUserId = GetCurrentUserId();

            _labRepo.UpdateResult(result);
            await _labRepo.SaveChangesAsync();

            return Ok(new { Message = "Lab result verified successfully." });
        }

        // ═════════════════════════════════════════════════════════════════
        //  ONLINE LAB REPORTS (Patient Portal Verification & Downloads)
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/lab/online-reports/my-patients ─────────────────────
        [HttpGet("online-reports/my-patients")]
        [Authorize]
        public async Task<IActionResult> GetMyLinkedPatients()
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue)
                return Unauthorized(new { Message = "Authentication required." });

            var currentUser = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId.Value);
            if (currentUser == null)
                return Unauthorized(new { Message = "User account not found." });

            var normUserPhone = NormalizeBdMobile(currentUser.PhoneNumber);
            var userEmail = currentUser.Email?.Trim().ToLowerInvariant();

            // Find patient IDs created by this user in AuditLogs
            var createdPatientIdStrings = await _context.AuditLogs
                .Where(a => a.UserId == userId.Value && a.EntityName == "Patient" && a.Action == "Create" && a.EntityId != null)
                .Select(a => a.EntityId!)
                .ToListAsync();

            var createdPatientIds = createdPatientIdStrings
                .Select(s => int.TryParse(s, out var pid) ? pid : 0)
                .Where(pid => pid > 0)
                .ToHashSet();

            var candidatePatients = await _context.Patients
                .Where(p => p.IsActive && (
                    p.UserId == userId.Value ||
                    (p.UserId == null && (
                        createdPatientIds.Contains(p.PatientId) ||
                        (userEmail != null && p.Email != null && p.Email.ToLower() == userEmail) ||
                        (!string.IsNullOrEmpty(normUserPhone) && p.PhoneNumber.Contains(normUserPhone.Substring(Math.Max(0, normUserPhone.Length - 8))))
                    ))
                ))
                .OrderByDescending(p => p.RegisteredAt)
                .ToListAsync();

            var authorizedPatients = new List<Patient>();
            bool hasDirectLink = candidatePatients.Any(p => p.UserId == userId.Value);

            foreach (var p in candidatePatients)
            {
                if (p.UserId == userId.Value)
                {
                    authorizedPatients.Add(p);
                    continue;
                }

                if (p.UserId == null)
                {
                    bool phoneMatch = !string.IsNullOrEmpty(normUserPhone) &&
                        (NormalizeBdMobile(p.PhoneNumber) == normUserPhone ||
                         NormalizeBdMobile(p.AlternatePhoneNumber) == normUserPhone);
                    bool emailMatch = !string.IsNullOrEmpty(userEmail) &&
                        !string.IsNullOrWhiteSpace(p.Email) &&
                        string.Equals(p.Email.Trim(), userEmail, StringComparison.OrdinalIgnoreCase);
                    bool createdByMe = createdPatientIds.Contains(p.PatientId);

                    if (phoneMatch || emailMatch || createdByMe)
                    {
                        if (!hasDirectLink && (phoneMatch || emailMatch))
                        {
                            p.UserId = userId.Value;
                            hasDirectLink = true;
                        }
                        authorizedPatients.Add(p);
                    }
                }
            }

            if (_context.ChangeTracker.HasChanges())
            {
                await _context.SaveChangesAsync();
            }

            var patientIds = authorizedPatients.Select(p => p.PatientId).ToList();
            var ordersByPatient = await _context.LabOrders
                .Include(o => o.Results)
                .Where(o => patientIds.Contains(o.PatientId) && o.Status != LabOrderStatus.Cancelled)
                .ToListAsync();

            var result = authorizedPatients.Select(p =>
            {
                var pOrders = ordersByPatient.Where(o => o.PatientId == p.PatientId).ToList();
                var publishedCount = pOrders.Count(IsOrderPublished);
                return new LinkedPatientLookupDto
                {
                    PatientId = p.PatientId,
                    Uhid = p.PatientCode,
                    FullName = $"{p.FirstName} {p.LastName}".Trim(),
                    FullNameBangla = !string.IsNullOrWhiteSpace(p.FirstNameBangla)
                        ? $"{p.FirstNameBangla} {p.LastNameBangla}".Trim()
                        : null,
                    MaskedMobile = MaskMobileNumber(p.PhoneNumber),
                    TotalReports = pOrders.Count,
                    PublishedReports = publishedCount
                };
            }).ToList();

            return Ok(result);
        }

        // ── POST /api/lab/online-reports/verify ─────────────────────────
        [HttpPost("online-reports/verify")]
        [Authorize]
        public async Task<IActionResult> VerifyOnlineReports([FromBody] VerifyOnlineReportRequestDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var userId = GetCurrentUserId();
            if (!userId.HasValue)
                return Unauthorized(new { Message = "Please sign in to access online lab reports." });

            var rateKey = $"u:{userId.Value}|ip:{GetClientIp() ?? "unknown"}";
            if (IsRateLimited(rateKey))
            {
                return StatusCode(StatusCodes.Status429TooManyRequests, new
                {
                    Message = "Too many verification attempts. Please wait a few minutes before trying again."
                });
            }

            var normalizedUhid = NormalizeUhid(dto.Uhid);
            var normalizedMobile = NormalizeBdMobile(dto.MobileNumber);

            if (string.IsNullOrWhiteSpace(normalizedUhid))
                return BadRequest(new { Message = "UHID / Patient Registration Number is required." });

            if (string.IsNullOrWhiteSpace(normalizedMobile) || !Regex.IsMatch(normalizedMobile, @"^01[3-9]\d{8}$"))
            {
                return BadRequest(new
                {
                    Message = "Please enter a valid Bangladesh mobile number (e.g., 01712345678 or +8801712345678)."
                });
            }

            // Look up active patient by normalized UHID (supports PAT-2001, PAT2001, P-123456, etc.)
            var compactUhid = normalizedUhid.Replace("-", "");
            var candidates = await _context.Patients
                .Where(p => p.IsActive && (
                    p.PatientCode.ToUpper() == normalizedUhid ||
                    p.PatientCode.Replace("-", "").ToUpper() == compactUhid
                ))
                .ToListAsync();

            var patient = candidates.FirstOrDefault();
            if (patient == null)
            {
                RecordVerificationAttempt(rateKey);
                return StatusCode(StatusCodes.Status403Forbidden, new { Message = GenericVerificationErrorMessage });
            }

            // Verify mobile number against patient's registered primary or alternate mobile number
            var patientPrimaryMobile = NormalizeBdMobile(patient.PhoneNumber);
            var patientAltMobile = NormalizeBdMobile(patient.AlternatePhoneNumber);

            bool mobileMatches = (!string.IsNullOrEmpty(patientPrimaryMobile) && patientPrimaryMobile == normalizedMobile)
                              || (!string.IsNullOrEmpty(patientAltMobile) && patientAltMobile == normalizedMobile);

            if (!mobileMatches)
            {
                RecordVerificationAttempt(rateKey);
                return StatusCode(StatusCodes.Status403Forbidden, new { Message = GenericVerificationErrorMessage });
            }

            // Verify that the signed-in user is authorized to access this patient's records
            bool isAuthorized = await IsUserAuthorizedForPatientAsync(userId.Value, patient);
            if (!isAuthorized)
            {
                RecordVerificationAttempt(rateKey);
                return StatusCode(StatusCodes.Status403Forbidden, new { Message = GenericVerificationErrorMessage });
            }

            // Load patient's lab orders, items, tests, and results
            var orders = await _context.LabOrders
                .Include(o => o.Doctor)
                .Include(o => o.Items)
                    .ThenInclude(i => i.LabTest)
                .Include(o => o.Results)
                    .ThenInclude(r => r.LabTest)
                .Where(o => o.PatientId == patient.PatientId && o.Status != LabOrderStatus.Cancelled)
                .OrderByDescending(o => o.OrderDate)
                .AsSplitQuery()
                .ToListAsync();

            var orderIds = orders.Select(o => o.LabOrderId).ToList();
            var attachedFiles = await _context.Files
                .Where(f => f.EntityType != null &&
                            f.EntityType.ToLower() == "laborder" &&
                            f.EntityId.HasValue &&
                            orderIds.Contains(f.EntityId.Value))
                .OrderByDescending(f => f.UploadedAt)
                .ToListAsync();

            var reportDtos = new List<OnlineLabReportItemDto>();

            foreach (var order in orders)
            {
                var items = order.Items.OrderBy(i => i.LabTest?.TestName ?? "").ToList();
                var resultsByTestId = order.Results
                    .GroupBy(r => r.LabTestId)
                    .ToDictionary(g => g.Key, g => g.OrderByDescending(r => r.ResultDate).First());

                var testItems = new List<OnlineReportTestItemDto>();
                foreach (var item in items)
                {
                    var test = item.LabTest;
                    resultsByTestId.TryGetValue(item.LabTestId, out var res);
                    var unit = test?.Unit;
                    string? refRange = null;
                    if (test != null && (test.NormalRangeMin.HasValue || test.NormalRangeMax.HasValue))
                    {
                        refRange = $"{test.NormalRangeMin ?? 0:0.##} – {test.NormalRangeMax ?? 0:0.##}{(string.IsNullOrWhiteSpace(unit) ? "" : " " + unit)}";
                    }

                    testItems.Add(new OnlineReportTestItemDto
                    {
                        LabTestId = item.LabTestId,
                        TestCode = test?.TestCode ?? $"T-{item.LabTestId}",
                        TestName = test?.TestName ?? $"Lab Test #{item.LabTestId}",
                        Category = test?.Category,
                        SampleType = test?.SampleType,
                        ItemStatus = item.Status,
                        ResultStatus = res != null ? res.Status.ToString() : "Pending",
                        ResultValue = res?.ResultValue,
                        Unit = unit,
                        ReferenceRange = refRange,
                        IsAbnormal = res?.IsAbnormal ?? false
                    });
                }

                // Also include any result whose LabTestId wasn't in LabOrderItems
                foreach (var res in order.Results.Where(r => items.All(i => i.LabTestId != r.LabTestId)))
                {
                    var test = res.LabTest;
                    var unit = test?.Unit;
                    string? refRange = null;
                    if (test != null && (test.NormalRangeMin.HasValue || test.NormalRangeMax.HasValue))
                    {
                        refRange = $"{test.NormalRangeMin ?? 0:0.##} – {test.NormalRangeMax ?? 0:0.##}{(string.IsNullOrWhiteSpace(unit) ? "" : " " + unit)}";
                    }

                    testItems.Add(new OnlineReportTestItemDto
                    {
                        LabTestId = res.LabTestId,
                        TestCode = test?.TestCode ?? $"T-{res.LabTestId}",
                        TestName = test?.TestName ?? $"Lab Test #{res.LabTestId}",
                        Category = test?.Category,
                        SampleType = test?.SampleType,
                        ItemStatus = "Completed",
                        ResultStatus = res.Status.ToString(),
                        ResultValue = res.ResultValue,
                        Unit = unit,
                        ReferenceRange = refRange,
                        IsAbnormal = res.IsAbnormal
                    });
                }

                bool isPublished = IsOrderPublished(order);
                DateTime? publishedDate = isPublished
                    ? order.Results
                        .Where(r => r.ResultDate.HasValue)
                        .Select(r => r.ResultDate!.Value)
                        .DefaultIfEmpty(order.OrderDate)
                        .Max()
                    : null;

                string reportStatus = ResolveReportStatusLabel(order, isPublished);

                // Check if an explicit FileAttachment exists and whether its physical file is missing
                var manualFile = attachedFiles.FirstOrDefault(f => f.EntityId == order.LabOrderId);
                bool hasMissingFile = false;
                if (manualFile != null)
                {
                    var resolvedPath = ResolveAttachmentPhysicalPath(manualFile.FilePath);
                    hasMissingFile = !System.IO.File.Exists(resolvedPath);
                }

                var doctorFullName = order.Doctor != null
                    ? $"{order.Doctor.FirstName} {order.Doctor.LastName}".Trim()
                    : "Duty Physician";

                var safeFileName = $"IsDBCare_LabReport_{order.LabOrderCode}_{patient.PatientCode}.pdf";

                reportDtos.Add(new OnlineLabReportItemDto
                {
                    LabOrderId = order.LabOrderId,
                    ReportNumber = order.LabOrderCode,
                    TestNames = testItems.Any()
                        ? string.Join(", ", testItems.Select(t => t.TestName))
                        : "Laboratory Investigation",
                    Tests = testItems,
                    DoctorName = doctorFullName,
                    TestDate = order.OrderDate,
                    SampleCollectedAt = order.SampleCollectedAt,
                    PublishedDate = publishedDate,
                    OrderStatus = order.Status.ToString(),
                    ReportStatus = reportStatus,
                    IsReady = isPublished,
                    IsDownloadable = isPublished && !hasMissingFile,
                    HasMissingFile = hasMissingFile,
                    IsPaid = order.IsPaid,
                    TotalTests = Math.Max(testItems.Count, 1),
                    CompletedTests = testItems.Count(t => string.Equals(t.ItemStatus, "Completed", StringComparison.OrdinalIgnoreCase)),
                    VerifiedTests = order.Results.Count(r => r.Status == LabResultStatus.Verified),
                    FileName = safeFileName
                });
            }

            var expiresAtUtc = DateTime.UtcNow.Add(VerificationTokenLifetime);
            var verificationToken = CreateVerificationToken(userId.Value, patient.PatientId, expiresAtUtc);

            await _auditLogRepo.LogAsync(
                userId,
                "VerifyOnlineReport",
                "Patient",
                patient.PatientId.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            var response = new VerifyOnlineReportResponseDto
            {
                VerificationToken = verificationToken,
                ExpiresAt = expiresAtUtc,
                Patient = new OnlineReportPatientSummaryDto
                {
                    PatientId = patient.PatientId,
                    Uhid = patient.PatientCode,
                    FullName = $"{patient.FirstName} {patient.LastName}".Trim(),
                    FullNameBangla = !string.IsNullOrWhiteSpace(patient.FirstNameBangla)
                        ? $"{patient.FirstNameBangla} {patient.LastNameBangla}".Trim()
                        : null,
                    Gender = patient.Gender.ToString(),
                    Age = CalculateAge(patient.DateOfBirth),
                    MaskedMobile = MaskMobileNumber(patient.PhoneNumber)
                },
                Reports = reportDtos
            };

            return Ok(response);
        }

        // ── GET /api/lab/online-reports/{labOrderId}/download ───────────
        [HttpGet("online-reports/{labOrderId}/download")]
        [Authorize]
        public async Task<IActionResult> DownloadOnlineReport(
            int labOrderId,
            [FromQuery] string? token = null)
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue)
                return Unauthorized(new { Message = "Authentication required." });

            var headerToken = Request.Headers["X-Report-Verification-Token"].FirstOrDefault();
            var effectiveToken = !string.IsNullOrWhiteSpace(headerToken) ? headerToken : token;

            var order = await _context.LabOrders
                .Include(o => o.Patient)
                .Include(o => o.Doctor)
                .Include(o => o.Items)
                    .ThenInclude(i => i.LabTest)
                .Include(o => o.Results)
                    .ThenInclude(r => r.LabTest)
                .AsSplitQuery()
                .FirstOrDefaultAsync(o => o.LabOrderId == labOrderId);

            if (order == null || order.Patient == null)
                return NotFound(new { Code = "ORDER_NOT_FOUND", Message = "Lab report record not found." });

            // Validate short-lived verification token scoped to (userId, patientId)
            if (string.IsNullOrWhiteSpace(effectiveToken) ||
                !ValidateVerificationToken(effectiveToken, userId.Value, order.PatientId))
            {
                return StatusCode(StatusCodes.Status403Forbidden, new
                {
                    Code = "VERIFICATION_EXPIRED",
                    Message = "Patient verification has expired or is invalid. Please verify your UHID and mobile number again."
                });
            }

            // Re-verify account authorization for this patient
            if (!await IsUserAuthorizedForPatientAsync(userId.Value, order.Patient))
            {
                return StatusCode(StatusCodes.Status403Forbidden, new
                {
                    Code = "FORBIDDEN",
                    Message = GenericVerificationErrorMessage
                });
            }

            // Enforce that only finalized, published reports can be downloaded
            if (!IsOrderPublished(order))
            {
                return BadRequest(new
                {
                    Code = "REPORT_PENDING",
                    Message = "This lab report is still pending verification and has not been published for download yet."
                });
            }

            var downloadFileName = $"IsDBCare_LabReport_{order.LabOrderCode}_{order.Patient.PatientCode}.pdf";

            // 1. Check if an explicit FileAttachment record exists for this LabOrder
            var manualFile = await _context.Files
                .Where(f => f.EntityType != null &&
                            f.EntityType.ToLower() == "laborder" &&
                            f.EntityId == order.LabOrderId)
                .OrderByDescending(f => f.UploadedAt)
                .FirstOrDefaultAsync();

            if (manualFile != null)
            {
                var manualPhysicalPath = ResolveAttachmentPhysicalPath(manualFile.FilePath);
                if (!System.IO.File.Exists(manualPhysicalPath))
                {
                    return NotFound(new
                    {
                        Code = "FILE_MISSING",
                        Message = "The report PDF file could not be found on the server. Please contact the laboratory desk."
                    });
                }

                var manualBytes = await System.IO.File.ReadAllBytesAsync(manualPhysicalPath);
                await _auditLogRepo.LogAsync(userId, "DownloadOnlineReport", "LabOrder", order.LabOrderId.ToString(),
                    ipAddress: GetClientIp());
                await _auditLogRepo.SaveChangesAsync();

                return File(manualBytes, "application/pdf", downloadFileName);
            }

            // 2. Generate & store the official PDF in private server storage (outside wwwroot)
            var privateReportsDir = GetPrivateLabReportsDirectory();
            Directory.CreateDirectory(privateReportsDir);
            var privateFilePath = Path.Combine(privateReportsDir, downloadFileName);

            var pdfBytes = LabReportPdfGenerator.GenerateOrderReportPdf(
                order,
                order.Patient,
                order.Doctor,
                order.Items,
                order.Results,
                MaskMobileNumber(order.Patient.PhoneNumber));

            await System.IO.File.WriteAllBytesAsync(privateFilePath, pdfBytes);

            await _auditLogRepo.LogAsync(userId, "DownloadOnlineReport", "LabOrder", order.LabOrderId.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return File(pdfBytes, "application/pdf", downloadFileName);
        }

        // ═════════════════════════════════════════════════════════════════
        //  PRIVATE HELPERS (Authorization, Normalization, Tokens, Storage)
        // ═════════════════════════════════════════════════════════════════

        private bool IsStaffUser() =>
            User.IsInRole("Admin") ||
            User.IsInRole("Doctor") ||
            User.IsInRole("LabTechnician") ||
            User.IsInRole("Receptionist") ||
            User.IsInRole("Nurse");

        /// <summary>
        /// Ensures the signed-in user is authorized to access the requested patient's lab reports.
        /// A matching UHID + mobile number alone does NOT grant access to another user's patient record.
        /// </summary>
        private async Task<bool> IsUserAuthorizedForPatientAsync(int currentUserId, Patient patient)
        {
            // 1. Explicit FK link on Patients.UserId
            if (patient.UserId.HasValue)
            {
                return patient.UserId.Value == currentUserId;
            }

            // 2. For unlinked patient rows (patient.UserId == null), check verified account relationship:
            //    - Matching registered account mobile number or email
            //    - Patient record created by this user in AuditLogs
            var currentUser = await _context.Users.FirstOrDefaultAsync(u => u.Id == currentUserId);
            if (currentUser == null || !currentUser.IsActive || currentUser.IsDeleted)
                return false;

            var userPhone = NormalizeBdMobile(currentUser.PhoneNumber);
            var patPhone = NormalizeBdMobile(patient.PhoneNumber);
            var patAltPhone = NormalizeBdMobile(patient.AlternatePhoneNumber);

            bool phoneMatchesAccount = !string.IsNullOrEmpty(userPhone) &&
                (userPhone == patPhone || userPhone == patAltPhone);

            bool emailMatchesAccount = !string.IsNullOrWhiteSpace(currentUser.Email) &&
                !string.IsNullOrWhiteSpace(patient.Email) &&
                string.Equals(currentUser.Email.Trim(), patient.Email.Trim(), StringComparison.OrdinalIgnoreCase);

            bool createdByThisUser = await _context.AuditLogs.AnyAsync(a =>
                a.UserId == currentUserId &&
                a.EntityName == "Patient" &&
                a.Action == "Create" &&
                a.EntityId == patient.PatientId.ToString());

            if (phoneMatchesAccount || emailMatchesAccount || createdByThisUser)
            {
                // Persist the 1-to-1 patient-account link if this user does not already have a linked Patient
                bool userAlreadyHasLinkedPatient = await _context.Patients.AnyAsync(p => p.UserId == currentUserId);
                if (!userAlreadyHasLinkedPatient)
                {
                    patient.UserId = currentUserId;
                    await _context.SaveChangesAsync();
                }
                return true;
            }

            // 3. Authorized laboratory/clinical staff (Admin, LabTechnician) verifying an unlinked walk-in patient
            if (User.IsInRole("Admin") || User.IsInRole("LabTechnician"))
            {
                return true;
            }

            return false;
        }

        private static bool IsOrderPublished(LabOrder order)
        {
            if (order.Status != LabOrderStatus.Completed)
                return false;
            if (order.Results == null || !order.Results.Any())
                return false;
            return order.Results.All(r => r.Status == LabResultStatus.Verified || r.Status == LabResultStatus.Completed)
                && order.Results.Any(r => r.Status == LabResultStatus.Verified);
        }

        private static string ResolveReportStatusLabel(LabOrder order, bool isPublished)
        {
            if (isPublished)
                return "Published";

            if (order.Status == LabOrderStatus.Completed && order.Results != null && order.Results.Any())
                return "Pending Verification";

            return order.Status switch
            {
                LabOrderStatus.InProgress => "In Progress",
                LabOrderStatus.SampleCollected => "Sample Collected",
                LabOrderStatus.Ordered => "Pending Sample",
                _ => "Pending"
            };
        }

        public static string NormalizeUhid(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
            var ascii = ConvertBanglaDigitsToAscii(raw).Trim().ToUpperInvariant();
            ascii = Regex.Replace(ascii, @"\s+", "");
            // Normalize PAT2001 -> PAT-2001, P123456 -> P-123456
            var match = Regex.Match(ascii, @"^(PAT|UHID|P)(\d{3,10})$");
            if (match.Success)
            {
                return $"{match.Groups[1].Value}-{match.Groups[2].Value}";
            }
            return ascii;
        }

        public static string NormalizeBdMobile(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
            var ascii = ConvertBanglaDigitsToAscii(raw).Trim();
            // Strip spaces, hyphens, parentheses, dots
            var cleaned = Regex.Replace(ascii, @"[\s\-\(\)\.]", "");

            if (cleaned.StartsWith("+880"))
                cleaned = "0" + cleaned[4..];
            else if (cleaned.StartsWith("00880"))
                cleaned = "0" + cleaned[5..];
            else if (cleaned.StartsWith("880") && cleaned.Length == 13)
                cleaned = "0" + cleaned[3..];
            else if (cleaned.Length == 10 && Regex.IsMatch(cleaned, @"^1[3-9]\d{8}$"))
                cleaned = "0" + cleaned;

            return cleaned;
        }

        private static string ConvertBanglaDigitsToAscii(string input)
        {
            var sb = new StringBuilder(input.Length);
            foreach (var ch in input)
            {
                if (ch >= '০' && ch <= '৯')
                    sb.Append((char)('0' + (ch - '০')));
                else
                    sb.Append(ch);
            }
            return sb.ToString();
        }

        private static string MaskMobileNumber(string? phone)
        {
            var norm = NormalizeBdMobile(phone);
            if (string.IsNullOrEmpty(norm) || norm.Length < 7)
                return "01*********";
            return $"{norm[..3]}*****{norm[^3..]}";
        }

        private static int CalculateAge(DateTime dob)
        {
            var today = DateTime.Today;
            var age = today.Year - dob.Year;
            if (dob.Date > today.AddYears(-age)) age--;
            return Math.Max(0, age);
        }

        private string CreateVerificationToken(int userId, int patientId, DateTime expiresAtUtc)
        {
            var expUnix = new DateTimeOffset(expiresAtUtc).ToUnixTimeSeconds();
            var payload = $"{userId}:{patientId}:{expUnix}";
            var secret = _configuration["JwtSettings:SecretKey"] ?? "HMS_Fallback_Secret_Key_2026";
            using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
            var sigBytes = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
            var sigHex = Convert.ToHexString(sigBytes);
            var combined = $"{payload}:{sigHex}";
            return Convert.ToBase64String(Encoding.UTF8.GetBytes(combined))
                .TrimEnd('=')
                .Replace('+', '-')
                .Replace('/', '_');
        }

        private bool ValidateVerificationToken(string token, int expectedUserId, int expectedPatientId)
        {
            try
            {
                var padded = token.Replace('-', '+').Replace('_', '/');
                switch (padded.Length % 4)
                {
                    case 2: padded += "=="; break;
                    case 3: padded += "="; break;
                }
                var decoded = Encoding.UTF8.GetString(Convert.FromBase64String(padded));
                var parts = decoded.Split(':');
                if (parts.Length != 4) return false;

                if (!int.TryParse(parts[0], out var tokenUserId) ||
                    !int.TryParse(parts[1], out var tokenPatientId) ||
                    !long.TryParse(parts[2], out var expUnix))
                {
                    return false;
                }

                if (tokenUserId != expectedUserId || tokenPatientId != expectedPatientId)
                    return false;

                var nowUnix = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
                if (nowUnix > expUnix)
                    return false;

                var payload = $"{tokenUserId}:{tokenPatientId}:{expUnix}";
                var secret = _configuration["JwtSettings:SecretKey"] ?? "HMS_Fallback_Secret_Key_2026";
                using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
                var expectedSigHex = Convert.ToHexString(hmac.ComputeHash(Encoding.UTF8.GetBytes(payload)));

                return CryptographicOperations.FixedTimeEquals(
                    Encoding.ASCII.GetBytes(parts[3].ToUpperInvariant()),
                    Encoding.ASCII.GetBytes(expectedSigHex));
            }
            catch
            {
                return false;
            }
        }

        private string GetPrivateLabReportsDirectory() =>
            Path.Combine(_env.ContentRootPath, "PrivateStorage", "LabReports");

        private string ResolveAttachmentPhysicalPath(string storedPath)
        {
            var relative = storedPath.TrimStart('/', '\\').Replace('/', Path.DirectorySeparatorChar);
            var privateCandidate = Path.Combine(_env.ContentRootPath, "PrivateStorage", relative);
            if (System.IO.File.Exists(privateCandidate))
                return privateCandidate;

            var webRoot = !string.IsNullOrWhiteSpace(_env.WebRootPath)
                ? _env.WebRootPath
                : Path.Combine(_env.ContentRootPath, "wwwroot");
            return Path.Combine(webRoot, relative);
        }

        private static bool IsRateLimited(string key)
        {
            var now = DateTime.UtcNow;
            var list = _verificationAttempts.GetOrAdd(key, _ => new List<DateTime>());
            lock (list)
            {
                list.RemoveAll(t => now - t > RateLimitWindow);
                return list.Count >= MaxVerificationAttempts;
            }
        }

        private static void RecordVerificationAttempt(string key)
        {
            var now = DateTime.UtcNow;
            var list = _verificationAttempts.GetOrAdd(key, _ => new List<DateTime>());
            lock (list)
            {
                list.RemoveAll(t => now - t > RateLimitWindow);
                list.Add(now);
            }
        }

        private int? GetCurrentUserId()
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return claim != null ? int.Parse(claim) : null;
        }

        private string? GetClientIp() => HttpContext.Connection.RemoteIpAddress?.ToString();
    }
}
