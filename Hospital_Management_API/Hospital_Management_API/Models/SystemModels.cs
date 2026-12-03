using System;
using System.ComponentModel.DataAnnotations;

namespace HMS.Data.Entities
{
    public enum NotificationType
    {
        AppointmentReminder, LabResultReady, PaymentDue, PrescriptionReady, BedAvailability, General
    }

    public enum NotificationChannel
    {
        InApp, SMS, Email, Push
    }

    public class Notification
    {
        public int NotificationId { get; set; }

        public int UserId { get; set; }
        public User User { get; set; } = null!;

        [Required, MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required, MaxLength(1000)]
        public string Message { get; set; } = string.Empty;

        [MaxLength(1000)]
        public string? MessageBangla { get; set; }

        public NotificationType Type { get; set; }

        // SMS is a very widely used channel in Bangladesh, alongside push/email/in-app
        public NotificationChannel Channel { get; set; } = NotificationChannel.InApp;

        public bool IsRead { get; set; }
        public DateTime? SentAt { get; set; }

        [MaxLength(50)]
        public string? ReferenceType { get; set; }
        public int? ReferenceId { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.Now;
    }

    public class AuditLog
    {
        public int AuditLogId { get; set; }

        public int? UserId { get; set; }
        public User? User { get; set; }

        [Required, MaxLength(100)]
        public string Action { get; set; } = string.Empty;         // Create, Update, Delete, Login, Logout

        [Required, MaxLength(100)]
        public string EntityName { get; set; } = string.Empty;

        [MaxLength(50)]
        public string? EntityId { get; set; }

        public string? OldValues { get; set; }                      // JSON snapshot (nvarchar(max))
        public string? NewValues { get; set; }                      // JSON snapshot (nvarchar(max))

        [MaxLength(50)]
        public string? IPAddress { get; set; }

        [MaxLength(300)]
        public string? UserAgent { get; set; }

        public DateTime Timestamp { get; set; } = DateTime.Now;
    }

    // Named FileAttachment (not "File") to avoid colliding with System.IO.File; maps to the "Files" table in the DbContext.
    public class FileAttachment
    {
        [Key]
        public int FileId { get; set; }

        [Required, MaxLength(255)]
        public string FileName { get; set; } = string.Empty;

        [Required, MaxLength(500)]
        public string FilePath { get; set; } = string.Empty;

        [MaxLength(50)]
        public string? FileType { get; set; }                       // MIME type

        public long? FileSizeBytes { get; set; }

        public int? UploadedByUserId { get; set; }
        public User? UploadedByUser { get; set; }

        // Polymorphic association: "Patient", "Doctor", "LabResult", etc.
        [MaxLength(50)]
        public string? EntityType { get; set; }
        public int? EntityId { get; set; }

        public DateTime UploadedAt { get; set; } = DateTime.Now;
    }
}
