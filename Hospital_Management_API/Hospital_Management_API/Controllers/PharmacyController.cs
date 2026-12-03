using System.Data;
using System.Security.Claims;
using Dapper;
using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Hospital_Management_API.Models.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace HMS.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class PharmacyController : ControllerBase
    {
        private readonly IPharmacyRepository _pharmacyRepo;
        private readonly IAuditLogRepository _auditLogRepo;
        private readonly string _connectionString;

        public PharmacyController(
            IPharmacyRepository pharmacyRepo,
            IAuditLogRepository auditLogRepo,
            IConfiguration configuration)
        {
            _pharmacyRepo = pharmacyRepo;
            _auditLogRepo = auditLogRepo;
            _connectionString = configuration.GetConnectionString("con")!;
        }

        // ═════════════════════════════════════════════════════════════════
        //  CATEGORIES
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/pharmacy/categories ─────────────────────────────────
        [HttpGet("categories")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAllCategories()
        {
            var categories = await _pharmacyRepo.GetAllCategoriesAsync();
            return Ok(categories);
        }

        // ── GET /api/pharmacy/categories/{id} ───────────────────────────
        [HttpGet("categories/{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetCategoryById(int id)
        {
            var category = await _pharmacyRepo.GetCategoryByIdAsync(id);
            if (category == null)
                return NotFound(new { Message = "Category not found." });
            return Ok(category);
        }

        // ── POST /api/pharmacy/categories ───────────────────────────────
        [HttpPost("categories")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> CreateCategory([FromBody] CreateCategoryDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var existing = await _pharmacyRepo.GetCategoryByNameAsync(dto.CategoryName);
            if (existing != null)
                return BadRequest(new { Message = "Category name already exists." });

            var category = new MedicineCategory
            {
                CategoryName = dto.CategoryName,
                Description = dto.Description
            };

            await _pharmacyRepo.AddCategoryAsync(category);
            await _pharmacyRepo.SaveChangesAsync();

            return CreatedAtAction(nameof(GetCategoryById), new { id = category.CategoryId },
                new { category.CategoryId, Message = "Category created successfully." });
        }

        // ── PUT /api/pharmacy/categories/{id} ───────────────────────────
        [HttpPut("categories/{id}")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> UpdateCategory(int id, [FromBody] CreateCategoryDto dto)
        {
            var category = await _pharmacyRepo.GetCategoryByIdAsync(id);
            if (category == null)
                return NotFound(new { Message = "Category not found." });

            category.CategoryName = dto.CategoryName;
            category.Description = dto.Description;
            _pharmacyRepo.UpdateCategory(category);
            await _pharmacyRepo.SaveChangesAsync();

            return Ok(new { Message = "Category updated successfully." });
        }

        // ── DELETE /api/pharmacy/categories/{id} ────────────────────────
        [HttpDelete("categories/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteCategory(int id)
        {
            var category = await _pharmacyRepo.GetCategoryByIdAsync(id);
            if (category == null)
                return NotFound(new { Message = "Category not found." });

            if (category.Medicines.Any())
                return BadRequest(new { Message = "Cannot delete category with existing medicines." });

            _pharmacyRepo.RemoveCategory(category);
            await _pharmacyRepo.SaveChangesAsync();

            return Ok(new { Message = "Category deleted successfully." });
        }

        // ═════════════════════════════════════════════════════════════════
        //  MEDICINES
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/pharmacy/medicines ──────────────────────────────────
        [HttpGet("medicines")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAllMedicines()
        {
            using var connection = new SqlConnection(_connectionString);
            var medicines = await connection.QueryAsync(
                "sp_GetAllMedicines",
                commandType: CommandType.StoredProcedure);
            return Ok(medicines);
        }

        // ── GET /api/pharmacy/medicines/{id} ────────────────────────────
        [HttpGet("medicines/{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetMedicineById(int id)
        {
            var medicine = await _pharmacyRepo.GetMedicineWithStockAsync(id);
            if (medicine == null)
                return NotFound(new { Message = "Medicine not found." });
            return Ok(medicine);
        }

        // ── GET /api/pharmacy/medicines/search?term=xxx ─────────────────
        [HttpGet("medicines/search")]
        [AllowAnonymous]
        public async Task<IActionResult> SearchMedicines([FromQuery] string term)
        {
            if (string.IsNullOrWhiteSpace(term))
                return BadRequest(new { Message = "Search term is required." });

            using var connection = new SqlConnection(_connectionString);
            var medicines = await connection.QueryAsync(
                "sp_SearchMedicines",
                new { SearchTerm = term },
                commandType: CommandType.StoredProcedure);
            return Ok(medicines);
        }

        // ── GET /api/pharmacy/medicines/category/{categoryId} ───────────
        [HttpGet("medicines/category/{categoryId}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetMedicinesByCategory(int categoryId)
        {
            var medicines = await _pharmacyRepo.GetByCategoryAsync(categoryId);
            return Ok(medicines);
        }

        // ── POST /api/pharmacy/medicines ────────────────────────────────
        [HttpPost("medicines")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> CreateMedicine([FromBody] CreateMedicineDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var medicine = new Medicine
            {
                MedicineName = dto.MedicineName,
                GenericName = dto.GenericName,
                BrandName = dto.BrandName,
                Manufacturer = dto.Manufacturer,
                CategoryId = dto.CategoryId,
                Strength = dto.Strength,
                Form = dto.Form,
                UnitPrice = dto.UnitPrice,
                UnitsPerStrip = dto.UnitsPerStrip,
                RequiresPrescription = dto.RequiresPrescription,
                DrugRegistrationNumber = dto.DrugRegistrationNumber
            };

            await _pharmacyRepo.AddAsync(medicine);
            await _pharmacyRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Create", "Medicine", medicine.MedicineId.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return CreatedAtAction(nameof(GetMedicineById), new { id = medicine.MedicineId },
                new { medicine.MedicineId, Message = "Medicine created successfully." });
        }

        // ── PUT /api/pharmacy/medicines/{id} ────────────────────────────
        [HttpPut("medicines/{id}")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> UpdateMedicine(int id, [FromBody] UpdateMedicineDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var medicine = await _pharmacyRepo.GetByIdAsync(id);
            if (medicine == null)
                return NotFound(new { Message = "Medicine not found." });

            medicine.MedicineName = dto.MedicineName;
            medicine.GenericName = dto.GenericName;
            medicine.BrandName = dto.BrandName;
            medicine.Manufacturer = dto.Manufacturer;
            medicine.CategoryId = dto.CategoryId;
            medicine.Strength = dto.Strength;
            medicine.Form = dto.Form;
            medicine.UnitPrice = dto.UnitPrice;
            medicine.UnitsPerStrip = dto.UnitsPerStrip;
            medicine.RequiresPrescription = dto.RequiresPrescription;
            medicine.IsActive = dto.IsActive;

            _pharmacyRepo.Update(medicine);
            await _pharmacyRepo.SaveChangesAsync();

            return Ok(new { Message = "Medicine updated successfully." });
        }

        // ── DELETE /api/pharmacy/medicines/{id} ─────────────────────────
        [HttpDelete("medicines/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteMedicine(int id)
        {
            var medicine = await _pharmacyRepo.GetByIdAsync(id);
            if (medicine == null)
                return NotFound(new { Message = "Medicine not found." });

            medicine.IsDeleted = true;
            medicine.DeletedAt = DateTime.Now;
            medicine.IsActive = false;
            _pharmacyRepo.Update(medicine);
            await _pharmacyRepo.SaveChangesAsync();

            return Ok(new { Message = "Medicine deleted successfully." });
        }

        // ═════════════════════════════════════════════════════════════════
        //  STOCK
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/pharmacy/stock/{medicineId} ────────────────────────
        [HttpGet("stock/{medicineId}")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> GetStockByMedicine(int medicineId)
        {
            var stock = await _pharmacyRepo.GetStockByMedicineAsync(medicineId);
            return Ok(stock);
        }

        // ── GET /api/pharmacy/stock/low ─────────────────────────────────
        [HttpGet("stock/low")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> GetLowStock()
        {
            using var connection = new SqlConnection(_connectionString);
            var stock = await connection.QueryAsync(
                "sp_GetLowStockItems",
                commandType: CommandType.StoredProcedure);
            return Ok(stock);
        }

        // ── GET /api/pharmacy/stock/expiring?beforeDate=xxx ─────────────
        [HttpGet("stock/expiring")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> GetExpiringStock([FromQuery] DateTime? beforeDate)
        {
            var date = beforeDate ?? DateTime.Today.AddMonths(3);
            using var connection = new SqlConnection(_connectionString);
            var stock = await connection.QueryAsync(
                "sp_GetExpiringStock",
                new { BeforeDate = date },
                commandType: CommandType.StoredProcedure);
            return Ok(stock);
        }

        // ── POST /api/pharmacy/stock ────────────────────────────────────
        [HttpPost("stock")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> AddStock([FromBody] CreateStockDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var stock = new MedicineStock
            {
                MedicineId = dto.MedicineId,
                BatchNumber = dto.BatchNumber,
                QuantityInStock = dto.QuantityInStock,
                PurchasePrice = dto.PurchasePrice,
                ExpiryDate = dto.ExpiryDate,
                ManufactureDate = dto.ManufactureDate,
                SupplierName = dto.SupplierName,
                ReceivedDate = DateTime.Now,
                ReorderLevel = dto.ReorderLevel
            };

            await _pharmacyRepo.AddStockAsync(stock);
            await _pharmacyRepo.SaveChangesAsync();

            return Ok(new { stock.StockId, Message = "Stock added successfully." });
        }

        // ── PUT /api/pharmacy/stock/{stockId} ───────────────────────────
        [HttpPut("stock/{stockId}")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> UpdateStock(int stockId, [FromBody] UpdateStockDto dto)
        {
            using var connection = new SqlConnection(_connectionString);
            var existing = await connection.QueryFirstOrDefaultAsync<MedicineStock>(
                "SELECT * FROM MedicineStocks WHERE StockId = @StockId",
                new { StockId = stockId });

            if (existing == null)
                return NotFound(new { Message = "Stock batch not found." });

            existing.QuantityInStock = dto.QuantityInStock;
            existing.ReorderLevel = dto.ReorderLevel;
            _pharmacyRepo.UpdateStock(existing);
            await _pharmacyRepo.SaveChangesAsync();

            return Ok(new { Message = "Stock updated successfully." });
        }

        // ═════════════════════════════════════════════════════════════════
        //  PHARMACY ORDERS
        // ═════════════════════════════════════════════════════════════════

        // ── GET /api/pharmacy/orders ────────────────────────────────────
        [HttpGet("orders")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> GetAllOrders()
        {
            using var connection = new SqlConnection(_connectionString);
            var orders = await connection.QueryAsync(
                @"SELECT po.PharmacyOrderId, po.OrderCode, po.PatientId,
                         p.FirstName + ' ' + p.LastName AS PatientName, p.PatientCode,
                         po.PrescriptionId, pr.PrescriptionCode,
                         po.OrderDate, po.TotalAmount, po.DiscountAmount, po.PaidAmount,
                         po.Status, po.ProcessedByUserId, u.UserName AS ProcessedBy, po.CreatedAt
                  FROM PharmacyOrders po
                  LEFT JOIN Patients p ON po.PatientId = p.PatientId
                  LEFT JOIN Prescriptions pr ON po.PrescriptionId = pr.PrescriptionId
                  LEFT JOIN Users u ON po.ProcessedByUserId = u.Id
                  ORDER BY po.OrderDate DESC, po.PharmacyOrderId DESC");
            return Ok(orders);
        }

        // ── GET /api/pharmacy/orders/{id} ───────────────────────────────
        [HttpGet("orders/{id}")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> GetOrderById(int id)
        {
            using var connection = new SqlConnection(_connectionString);
            using var multi = await connection.QueryMultipleAsync(
                "sp_GetPharmacyOrderWithItems",
                new { OrderId = id },
                commandType: CommandType.StoredProcedure);

            var order = await multi.ReadFirstOrDefaultAsync();
            if (order == null)
                return NotFound(new { Message = "Pharmacy order not found." });

            var items = await multi.ReadAsync();
            return Ok(new { Order = order, Items = items });
        }

        // ── GET /api/pharmacy/orders/patient/{patientId} ────────────────
        [HttpGet("orders/patient/{patientId}")]
        [Authorize(Roles = "Admin,Pharmacist,Doctor,Patient,User")]
        public async Task<IActionResult> GetOrdersByPatient(int patientId)
        {
            var orders = await _pharmacyRepo.GetOrdersByPatientAsync(patientId);
            return Ok(orders);
        }

        // ── GET /api/pharmacy/orders/status/{status} ────────────────────
        [HttpGet("orders/status/{status}")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> GetOrdersByStatus(PharmacyOrderStatus status)
        {
            var orders = await _pharmacyRepo.GetOrdersByStatusAsync(status);
            return Ok(orders);
        }

        // ── POST /api/pharmacy/orders ───────────────────────────────────
        [HttpPost("orders")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> CreateOrder([FromBody] CreatePharmacyOrderDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var order = new PharmacyOrder
            {
                OrderCode = dto.OrderCode,
                PatientId = dto.PatientId,
                PrescriptionId = dto.PrescriptionId,
                OrderDate = DateTime.Now,
                DiscountAmount = dto.DiscountAmount,
                ProcessedByUserId = GetCurrentUserId(),
                Status = PharmacyOrderStatus.Pending,
                CreatedAt = DateTime.Now
            };

            decimal totalAmount = 0;
            var orderItems = new List<PharmacyOrderItem>();

            foreach (var item in dto.Items)
            {
                var subtotal = item.Quantity * item.UnitPrice;
                totalAmount += subtotal;
                orderItems.Add(new PharmacyOrderItem
                {
                    MedicineId = item.MedicineId,
                    StockId = item.StockId,
                    Quantity = item.Quantity,
                    UnitPrice = item.UnitPrice,
                    Subtotal = subtotal
                });
            }

            order.TotalAmount = totalAmount;
            order.PaidAmount = dto.PaidAmount;
            order.Items = orderItems;

            await _pharmacyRepo.AddOrderAsync(order);
            await _pharmacyRepo.SaveChangesAsync();

            // Deduct stock
            foreach (var item in dto.Items.Where(i => i.StockId.HasValue))
            {
                using var connection = new SqlConnection(_connectionString);
                await connection.ExecuteAsync(
                    "UPDATE MedicineStocks SET QuantityInStock = QuantityInStock - @Quantity WHERE StockId = @StockId AND QuantityInStock >= @Quantity",
                    new { item.Quantity, item.StockId });
            }

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Create", "PharmacyOrder", order.PharmacyOrderId.ToString(),
                ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return CreatedAtAction(nameof(GetOrderById), new { id = order.PharmacyOrderId },
                new { order.PharmacyOrderId, order.OrderCode, Message = "Pharmacy order created successfully." });
        }

        // ── PUT /api/pharmacy/orders/{id}/status ────────────────────────
        [HttpPut("orders/{id}/status")]
        [Authorize(Roles = "Admin,Pharmacist")]
        public async Task<IActionResult> UpdateOrderStatus(int id, [FromBody] UpdatePharmacyOrderStatusDto dto)
        {
            var order = await _pharmacyRepo.GetOrderByIdAsync(id);
            if (order == null)
                return NotFound(new { Message = "Pharmacy order not found." });

            order.Status = dto.Status;
            _pharmacyRepo.UpdateOrder(order);
            await _pharmacyRepo.SaveChangesAsync();

            return Ok(new { Message = $"Order status updated to {dto.Status}." });
        }

        // ── Helpers ─────────────────────────────────────────────────────
        private int? GetCurrentUserId()
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return claim != null ? int.Parse(claim) : null;
        }

        private string? GetClientIp() => HttpContext.Connection.RemoteIpAddress?.ToString();
    }

  

}
