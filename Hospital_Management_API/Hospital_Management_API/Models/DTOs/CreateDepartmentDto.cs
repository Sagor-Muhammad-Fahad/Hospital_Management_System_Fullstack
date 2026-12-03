namespace Hospital_Management_API.Models.DTOs
{
    public class CreateDepartmentDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string DepartmentName { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.MaxLength(300)]
        public string? Description { get; set; }
        [System.ComponentModel.DataAnnotations.MaxLength(10)]
        public string? FloorNumber { get; set; }
    }

    public class UpdateDepartmentDto
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(100)]
        public string DepartmentName { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.MaxLength(300)]
        public string? Description { get; set; }
        [System.ComponentModel.DataAnnotations.MaxLength(10)]
        public string? FloorNumber { get; set; }
        public int? HeadDoctorId { get; set; }
        public bool IsActive { get; set; } = true;
    }
}
