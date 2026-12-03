using System.Security.Claims;
using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Hospital_Management_API.Models.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HMS.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class FileController : ControllerBase
    {
        private readonly IFileRepository _fileRepo;
        private readonly IDoctorRepository _doctorRepo;
        private readonly IAuditLogRepository _auditLogRepo;
        private readonly IWebHostEnvironment _env;

        // Allowed file extensions for security
        private static readonly HashSet<string> AllowedImageExtensions = new(StringComparer.OrdinalIgnoreCase)
        {
            ".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".svg"
        };

        private static readonly HashSet<string> AllowedDocExtensions = new(StringComparer.OrdinalIgnoreCase)
        {
            ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".txt", ".csv"
        };

        private const long MaxFileSizeBytes = 10 * 1024 * 1024; // 10 MB

        public FileController(
            IFileRepository fileRepo,
            IDoctorRepository doctorRepo,
            IAuditLogRepository auditLogRepo,
            IWebHostEnvironment env)
        {
            _fileRepo = fileRepo;
            _doctorRepo = doctorRepo;
            _auditLogRepo = auditLogRepo;
            _env = env;
        }

        private string GetWebRootPath() =>
            !string.IsNullOrWhiteSpace(_env.WebRootPath)
                ? _env.WebRootPath
                : Path.Combine(_env.ContentRootPath, "wwwroot");

        // ── POST /api/file/upload ───────────────────────────────────────
        [HttpPost("upload")]
        public async Task<IActionResult> Upload([FromForm] FileUploadDto dto)
        {
            if (dto.File == null || dto.File.Length == 0)
                return BadRequest(new { Message = "No file provided." });

            if (dto.File.Length > MaxFileSizeBytes)
                return BadRequest(new { Message = $"File size exceeds maximum allowed size of {MaxFileSizeBytes / (1024 * 1024)} MB." });

            var extension = Path.GetExtension(dto.File.FileName).ToLowerInvariant();
            var allAllowed = AllowedImageExtensions.Union(AllowedDocExtensions).ToHashSet(StringComparer.OrdinalIgnoreCase);

            if (!allAllowed.Contains(extension))
                return BadRequest(new { Message = $"File type '{extension}' is not allowed." });

            // Determine subfolder based on entity type
            var subFolder = string.IsNullOrWhiteSpace(dto.EntityType)
                ? "general"
                : dto.EntityType.ToLowerInvariant();

            // Build path: wwwroot/uploads/{entityType}/{yyyy-MM}/
            var monthFolder = DateTime.Now.ToString("yyyy-MM");
            var uploadPath = Path.Combine(GetWebRootPath(), "uploads", subFolder, monthFolder);
            Directory.CreateDirectory(uploadPath);

            // Generate unique filename
            var uniqueFileName = $"{Guid.NewGuid():N}{extension}";
            var filePath = Path.Combine(uploadPath, uniqueFileName);

            // Save file to wwwroot
            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await dto.File.CopyToAsync(stream);
            }

            // Relative URL for access
            var relativeUrl = $"/uploads/{subFolder}/{monthFolder}/{uniqueFileName}";

            // Determine file type
            var fileType = AllowedImageExtensions.Contains(extension) ? "Image" : "Document";

            // Save metadata to database
            var fileAttachment = new FileAttachment
            {
                FileName = dto.File.FileName,
                FilePath = relativeUrl,
                FileType = fileType,
                FileSizeBytes = dto.File.Length,
                EntityType = dto.EntityType ?? "General",
                EntityId = dto.EntityId ?? 0,
                UploadedByUserId = GetCurrentUserId(),
                UploadedAt = DateTime.Now
            };

            await _fileRepo.AddAsync(fileAttachment);
            await _fileRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Upload", "File", fileAttachment.FileId.ToString(),
                newValues: dto.File.FileName, ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new
            {
                fileAttachment.FileId,
                fileAttachment.FileName,
                Url = relativeUrl,
                fileAttachment.FileType,
                fileAttachment.FileSizeBytes,
                Message = "File uploaded successfully."
            });
        }

        // ── POST /api/file/upload-multiple ──────────────────────────────
        [HttpPost("upload-multiple")]
        public async Task<IActionResult> UploadMultiple([FromForm] MultiFileUploadDto dto)
        {
            if (dto.Files == null || !dto.Files.Any())
                return BadRequest(new { Message = "No files provided." });

            if (dto.Files.Count > 10)
                return BadRequest(new { Message = "Maximum 10 files can be uploaded at once." });

            var uploadedFiles = new List<object>();

            foreach (var file in dto.Files)
            {
                if (file.Length > MaxFileSizeBytes)
                    continue;

                var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
                var allAllowed = AllowedImageExtensions.Union(AllowedDocExtensions).ToHashSet(StringComparer.OrdinalIgnoreCase);

                if (!allAllowed.Contains(extension))
                    continue;

                var subFolder = string.IsNullOrWhiteSpace(dto.EntityType)
                    ? "general"
                    : dto.EntityType.ToLowerInvariant();

                var monthFolder = DateTime.Now.ToString("yyyy-MM");
                var uploadPath = Path.Combine(GetWebRootPath(), "uploads", subFolder, monthFolder);
                Directory.CreateDirectory(uploadPath);

                var uniqueFileName = $"{Guid.NewGuid():N}{extension}";
                var filePath = Path.Combine(uploadPath, uniqueFileName);

                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await file.CopyToAsync(stream);
                }

                var relativeUrl = $"/uploads/{subFolder}/{monthFolder}/{uniqueFileName}";
                var fileType = AllowedImageExtensions.Contains(extension) ? "Image" : "Document";

                var fileAttachment = new FileAttachment
                {
                    FileName = file.FileName,
                    FilePath = relativeUrl,
                    FileType = fileType,
                    FileSizeBytes = file.Length,
                    EntityType = dto.EntityType ?? "General",
                    EntityId = dto.EntityId ?? 0,
                    UploadedByUserId = GetCurrentUserId(),
                    UploadedAt = DateTime.Now
                };

                await _fileRepo.AddAsync(fileAttachment);
                uploadedFiles.Add(new
                {
                    fileAttachment.FileName,
                    Url = relativeUrl,
                    fileAttachment.FileType,
                    fileAttachment.FileSizeBytes
                });
            }

            await _fileRepo.SaveChangesAsync();

            return Ok(new
            {
                Count = uploadedFiles.Count,
                Files = uploadedFiles,
                Message = $"{uploadedFiles.Count} file(s) uploaded successfully."
            });
        }

        // ── GET /api/file/entity/{entityType}/{entityId} ────────────────
        [HttpGet("entity/{entityType}/{entityId}")]
        public async Task<IActionResult> GetByEntity(string entityType, int entityId)
        {
            var files = await _fileRepo.GetByEntityAsync(entityType, entityId);
            return Ok(files);
        }

        // ── GET /api/file/user/{userId} ─────────────────────────────────
        [HttpGet("user/{userId}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetByUploader(int userId)
        {
            var files = await _fileRepo.GetByUploaderAsync(userId);
            return Ok(files);
        }

        // ── GET /api/file/type/{fileType} ───────────────────────────────
        [HttpGet("type/{fileType}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetByFileType(string fileType)
        {
            var files = await _fileRepo.GetByFileTypeAsync(fileType);
            return Ok(files);
        }

        // ── GET /api/file/{id} ──────────────────────────────────────────
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var file = await _fileRepo.GetByIdAsync(id);
            if (file == null)
                return NotFound(new { Message = "File not found." });
            return Ok(file);
        }

        // ── GET /api/file/{id}/download ─────────────────────────────────
        [HttpGet("{id}/download")]
        public async Task<IActionResult> Download(int id)
        {
            var file = await _fileRepo.GetByIdAsync(id);
            if (file == null)
                return NotFound(new { Message = "File not found." });

            var physicalPath = Path.Combine(GetWebRootPath(), file.FilePath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));

            if (!System.IO.File.Exists(physicalPath))
                return NotFound(new { Message = "Physical file not found on server." });

            var bytes = await System.IO.File.ReadAllBytesAsync(physicalPath);
            return File(bytes, file.FileType ?? "application/octet-stream", file.FileName);
        }

        // ── DELETE /api/file/{id} ───────────────────────────────────────
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var file = await _fileRepo.GetByIdAsync(id);
            if (file == null)
                return NotFound(new { Message = "File not found." });

            // Delete physical file from wwwroot
            var physicalPath = Path.Combine(GetWebRootPath(), file.FilePath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
            if (System.IO.File.Exists(physicalPath))
            {
                System.IO.File.Delete(physicalPath);
            }

            // Delete database record
            _fileRepo.Remove(file);
            await _fileRepo.SaveChangesAsync();

            var userId = GetCurrentUserId();
            await _auditLogRepo.LogAsync(userId, "Delete", "File", id.ToString(),
                oldValues: file.FileName, ipAddress: GetClientIp());
            await _auditLogRepo.SaveChangesAsync();

            return Ok(new { Message = "File deleted successfully." });
        }

        // ── POST /api/file/upload-profile-image ────────────────────────
        [HttpPost("upload-profile-image")]
        public async Task<IActionResult> UploadProfileImage([FromForm] ProfileImageUploadDto dto)
        {
            if (dto.File == null || dto.File.Length == 0)
                return BadRequest(new { Message = "No file provided." });

            if (dto.File.Length > 5 * 1024 * 1024) // 5 MB max for profile images
                return BadRequest(new { Message = "Profile image size cannot exceed 5 MB." });

            var extension = Path.GetExtension(dto.File.FileName).ToLowerInvariant();
            if (!AllowedImageExtensions.Contains(extension))
                return BadRequest(new { Message = "Only image files are allowed for profile pictures." });

            var entityType = string.IsNullOrWhiteSpace(dto.EntityType) ? "Doctor" : dto.EntityType.Trim();

            // Build path: wwwroot/images/profiles/
            var profilePath = Path.Combine(GetWebRootPath(), "images", "profiles");
            Directory.CreateDirectory(profilePath);

            var uniqueFileName = $"{entityType.ToLowerInvariant()}_{dto.EntityId}_{Guid.NewGuid():N}{extension}";
            var filePath = Path.Combine(profilePath, uniqueFileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await dto.File.CopyToAsync(stream);
            }

            var relativeUrl = $"/images/profiles/{uniqueFileName}";

            // Save metadata
            var fileAttachment = new FileAttachment
            {
                FileName = dto.File.FileName,
                FilePath = relativeUrl,
                FileType = "ProfileImage",
                FileSizeBytes = dto.File.Length,
                EntityType = entityType,
                EntityId = dto.EntityId,
                UploadedByUserId = GetCurrentUserId(),
                UploadedAt = DateTime.Now
            };

            await _fileRepo.AddAsync(fileAttachment);
            await _fileRepo.SaveChangesAsync();

            // Immediately associate the uploaded profile image with the target Doctor record if EntityId > 0
            if (string.Equals(entityType, "Doctor", StringComparison.OrdinalIgnoreCase) && dto.EntityId > 0)
            {
                var doctor = await _doctorRepo.GetByIdAsync(dto.EntityId);
                if (doctor != null)
                {
                    doctor.ProfileImageUrl = relativeUrl;
                    _doctorRepo.Update(doctor);
                    await _doctorRepo.SaveChangesAsync();
                }
            }

            return Ok(new
            {
                fileAttachment.FileId,
                Url = relativeUrl,
                FullUrl = $"{Request.Scheme}://{Request.Host}{relativeUrl}",
                Message = "Profile image uploaded successfully."
            });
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
