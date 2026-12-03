namespace Hospital_Management_API.Models.DTOs
{
    public class FileUploadDto
    {
        [System.ComponentModel.DataAnnotations.Required]
        public IFormFile File { get; set; } = null!;
        public string? EntityType { get; set; }
        public int? EntityId { get; set; }
    }

    public class MultiFileUploadDto
    {
        [System.ComponentModel.DataAnnotations.Required]
        public List<IFormFile> Files { get; set; } = new();
        public string? EntityType { get; set; }
        public int? EntityId { get; set; }
    }

    public class ProfileImageUploadDto
    {
        [System.ComponentModel.DataAnnotations.Required]
        public IFormFile File { get; set; } = null!;
        [System.ComponentModel.DataAnnotations.Required]
        public string EntityType { get; set; } = string.Empty;
        public int EntityId { get; set; }
    }
}
