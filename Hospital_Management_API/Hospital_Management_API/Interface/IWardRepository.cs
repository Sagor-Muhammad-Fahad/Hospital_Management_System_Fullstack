using HMS.Data.Entities;

namespace HMS.Interface
{
    /// <summary>
    /// Repository contract for <see cref="Room"/>, <see cref="Bed"/>, and <see cref="BedAllocation"/>.
    /// </summary>
    public interface IWardRepository : IRepository<Room>
    {
        // ── Rooms ───────────────────────────────────────────────────────
        Task<Room?> GetByRoomNumberAsync(string roomNumber);
        Task<Room?> GetRoomWithBedsAsync(int roomId);
        Task<IEnumerable<Room>> GetByTypeAsync(RoomType roomType);
        Task<IEnumerable<Room>> GetByDepartmentAsync(int departmentId);
        Task<IEnumerable<Room>> GetActiveRoomsAsync();

        // ── Beds ────────────────────────────────────────────────────────
        Task<Bed?> GetBedByIdAsync(int bedId);
        Task<IEnumerable<Bed>> GetBedsByRoomAsync(int roomId);
        Task<IEnumerable<Bed>> GetAvailableBedsAsync();
        Task<IEnumerable<Bed>> GetBedsByStatusAsync(BedStatus status);
        Task AddBedAsync(Bed bed);
        void UpdateBed(Bed bed);
        void RemoveBed(Bed bed);

        // ── Bed allocations ─────────────────────────────────────────────
        Task<BedAllocation?> GetAllocationByIdAsync(int allocationId);
        Task<BedAllocation?> GetActiveAllocationByBedAsync(int bedId);
        Task<IEnumerable<BedAllocation>> GetAllocationsByPatientAsync(int patientId);
        Task<IEnumerable<BedAllocation>> GetActiveAllocationsAsync();
        Task AddAllocationAsync(BedAllocation allocation);
        void UpdateAllocation(BedAllocation allocation);
    }
}
