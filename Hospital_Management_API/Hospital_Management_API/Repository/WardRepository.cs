using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Microsoft.EntityFrameworkCore;

namespace HMS.Repository
{
    public class WardRepository : Repository<Room>, IWardRepository
    {
        public WardRepository(ApplicationDbContext context) : base(context) { }

        // ── Rooms ───────────────────────────────────────────────────────

        public async Task<Room?> GetByRoomNumberAsync(string roomNumber)
        {
            return await _dbSet.FirstOrDefaultAsync(r => r.RoomNumber == roomNumber);
        }

        public async Task<Room?> GetRoomWithBedsAsync(int roomId)
        {
            return await _dbSet
                .Include(r => r.Beds)
                .Include(r => r.Department)
                .FirstOrDefaultAsync(r => r.RoomId == roomId);
        }

        public async Task<IEnumerable<Room>> GetByTypeAsync(RoomType roomType)
        {
            return await _dbSet
                .Include(r => r.Department)
                .Where(r => r.RoomType == roomType && r.IsActive)
                .OrderBy(r => r.RoomNumber)
                .ToListAsync();
        }

        public async Task<IEnumerable<Room>> GetByDepartmentAsync(int departmentId)
        {
            return await _dbSet
                .Include(r => r.Beds)
                .Where(r => r.DepartmentId == departmentId && r.IsActive)
                .OrderBy(r => r.RoomNumber)
                .ToListAsync();
        }

        public async Task<IEnumerable<Room>> GetActiveRoomsAsync()
        {
            return await _dbSet
                .Include(r => r.Department)
                .Include(r => r.Beds)
                .Where(r => r.IsActive)
                .OrderBy(r => r.FloorNumber)
                .ThenBy(r => r.RoomNumber)
                .ToListAsync();
        }

        // ── Beds ────────────────────────────────────────────────────────

        public async Task<Bed?> GetBedByIdAsync(int bedId)
        {
            return await _context.Beds
                .Include(b => b.Room)
                    .ThenInclude(r => r.Department)
                .FirstOrDefaultAsync(b => b.BedId == bedId);
        }

        public async Task<IEnumerable<Bed>> GetBedsByRoomAsync(int roomId)
        {
            return await _context.Beds
                .Where(b => b.RoomId == roomId)
                .OrderBy(b => b.BedNumber)
                .ToListAsync();
        }

        public async Task<IEnumerable<Bed>> GetAvailableBedsAsync()
        {
            return await _context.Beds
                .Include(b => b.Room)
                    .ThenInclude(r => r.Department)
                .Where(b => b.Status == BedStatus.Available)
                .OrderBy(b => b.Room.FloorNumber)
                .ThenBy(b => b.Room.RoomNumber)
                .ThenBy(b => b.BedNumber)
                .ToListAsync();
        }

        public async Task<IEnumerable<Bed>> GetBedsByStatusAsync(BedStatus status)
        {
            return await _context.Beds
                .Include(b => b.Room)
                .Where(b => b.Status == status)
                .OrderBy(b => b.Room.RoomNumber)
                .ThenBy(b => b.BedNumber)
                .ToListAsync();
        }

        public async Task AddBedAsync(Bed bed)
        {
            await _context.Beds.AddAsync(bed);
        }

        public void UpdateBed(Bed bed)
        {
            _context.Beds.Update(bed);
        }

        public void RemoveBed(Bed bed)
        {
            _context.Beds.Remove(bed);
        }

        // ── Bed allocations ─────────────────────────────────────────────

        public async Task<BedAllocation?> GetAllocationByIdAsync(int allocationId)
        {
            return await _context.BedAllocations
                .Include(a => a.Bed)
                    .ThenInclude(b => b.Room)
                .Include(a => a.Patient)
                .Include(a => a.AdmittedByDoctor)
                .FirstOrDefaultAsync(a => a.AllocationId == allocationId);
        }

        public async Task<BedAllocation?> GetActiveAllocationByBedAsync(int bedId)
        {
            return await _context.BedAllocations
                .Include(a => a.Patient)
                .Include(a => a.AdmittedByDoctor)
                .FirstOrDefaultAsync(a => a.BedId == bedId && a.Status == BedAllocationStatus.Active);
        }

        public async Task<IEnumerable<BedAllocation>> GetAllocationsByPatientAsync(int patientId)
        {
            return await _context.BedAllocations
                .Include(a => a.Bed)
                    .ThenInclude(b => b.Room)
                .Include(a => a.AdmittedByDoctor)
                .Where(a => a.PatientId == patientId)
                .OrderByDescending(a => a.AdmissionDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<BedAllocation>> GetActiveAllocationsAsync()
        {
            return await _context.BedAllocations
                .Include(a => a.Bed)
                    .ThenInclude(b => b.Room)
                .Include(a => a.Patient)
                .Include(a => a.AdmittedByDoctor)
                .Where(a => a.Status == BedAllocationStatus.Active)
                .OrderBy(a => a.AdmissionDate)
                .ToListAsync();
        }

        public async Task AddAllocationAsync(BedAllocation allocation)
        {
            await _context.BedAllocations.AddAsync(allocation);
        }

        public void UpdateAllocation(BedAllocation allocation)
        {
            _context.BedAllocations.Update(allocation);
        }
    }
}
