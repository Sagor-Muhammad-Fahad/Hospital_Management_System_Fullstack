using HMS.Data.Entities;

namespace Hospital_Management_API.Models.DTOs
{
    public class CreateNotificationDto
    {
        public int UserId { get; set; }
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(200)]
        public string Title { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required]
        public string Message { get; set; } = string.Empty;
        public string? MessageBangla { get; set; }
        public NotificationType Type { get; set; } = NotificationType.General;
        public NotificationChannel Channel { get; set; } = NotificationChannel.InApp;
        public string? ReferenceType { get; set; }
        public int? ReferenceId { get; set; }
    }

    public class CreateBulkNotificationDto
    {
        [System.ComponentModel.DataAnnotations.Required]
        public List<int> UserIds { get; set; } = new();
        [System.ComponentModel.DataAnnotations.Required]
        public string Title { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required]
        public string Message { get; set; } = string.Empty;
        public string? MessageBangla { get; set; }
        public NotificationType Type { get; set; } = NotificationType.General;
        public NotificationChannel Channel { get; set; } = NotificationChannel.InApp;
        public string? ReferenceType { get; set; }
        public int? ReferenceId { get; set; }
    }
}
