using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace HMS.Data.Entities
{
    public enum RoomType
    {
        General, Cabin, ICU, HDU, OperationTheatre, Chamber
    }

    public class Room
    {
        public int RoomId { get; set; }

        [Required, MaxLength(20)]
        public string RoomNumber { get; set; } = string.Empty;

        public RoomType RoomType { get; set; }

        [MaxLength(10)]
        public string? FloorNumber { get; set; }

        public int? DepartmentId { get; set; }
        public Department? Department { get; set; }

        public int Capacity { get; set; } = 1;

        [Column(TypeName = "decimal(10,2)")]
        public decimal? DailyChargeAmount { get; set; }      

        public bool IsActive { get; set; } = true;

        public ICollection<Bed> Beds { get; set; } = new List<Bed>();
    }

    public enum BedStatus
    {
        Available, Occupied, Maintenance, Reserved
    }

    public class Bed
    {
        public int BedId { get; set; }

        public int RoomId { get; set; }
        public Room Room { get; set; } = null!;

        [Required, MaxLength(20)]
        public string BedNumber { get; set; } = string.Empty;

        [MaxLength(30)]
        public string? BedType { get; set; }

        public BedStatus Status { get; set; } = BedStatus.Available;

        [Column(TypeName = "decimal(10,2)")]
        public decimal? DailyChargeAmount { get; set; }

        public ICollection<BedAllocation> Allocations { get; set; } = new List<BedAllocation>();
    }

    public enum BedAllocationStatus
    {
        Active, Discharged, Transferred
    }

    public class BedAllocation
    {
        [Key]
        public int AllocationId { get; set; }

        public int BedId { get; set; }
        public Bed Bed { get; set; } = null!;

        public int PatientId { get; set; }
        public Patient Patient { get; set; } = null!;

        public int? AdmittedByDoctorId { get; set; }
        public Doctor? AdmittedByDoctor { get; set; }

        public DateTime AdmissionDate { get; set; } = DateTime.Now;
        public DateTime? ExpectedDischargeDate { get; set; }
        public DateTime? ActualDischargeDate { get; set; }

        [MaxLength(500)]
        public string? AdmissionReason { get; set; }

        [MaxLength(500)]
        public string? DischargeNotes { get; set; }

        public BedAllocationStatus Status { get; set; } = BedAllocationStatus.Active;

        [NotMapped]
        public int? TotalDaysStayed { get; set; }

        [NotMapped]
        [Column(TypeName = "decimal(10,2)")]
        public decimal? TotalChargeAmount { get; set; }
    }
}
