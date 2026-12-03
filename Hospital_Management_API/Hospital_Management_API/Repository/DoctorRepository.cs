using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Microsoft.EntityFrameworkCore;

namespace HMS.Repository
{
    public class DoctorRepository : Repository<Doctor>, IDoctorRepository
    {
        public DoctorRepository(ApplicationDbContext context) : base(context) { }

        // ── Doctor lookups ──────────────────────────────────────────────

        public async Task<Doctor?> GetByCodeAsync(string doctorCode)
        {
            return await _dbSet
                .Include(d => d.Department)
                .FirstOrDefaultAsync(d => d.DoctorCode == doctorCode);
        }

        public async Task<Doctor?> GetByBMDCAsync(string bmdcRegistrationNumber)
        {
            return await _dbSet.FirstOrDefaultAsync(d => d.BMDCRegistrationNumber == bmdcRegistrationNumber);
        }

        public async Task<Doctor?> GetByUserIdAsync(int userId)
        {
            return await _dbSet
                .Include(d => d.Department)
                .FirstOrDefaultAsync(d => d.UserId == userId);
        }

        public async Task<Doctor?> GetWithSchedulesAsync(int doctorId)
        {
            return await _dbSet
                .Include(d => d.Department)
                .Include(d => d.Schedules)
                .FirstOrDefaultAsync(d => d.DoctorId == doctorId);
        }

        public async Task<Doctor?> GetWithAppointmentsAsync(int doctorId)
        {
            return await _dbSet
                .Include(d => d.Appointments)
                    .ThenInclude(a => a.Patient)
                .FirstOrDefaultAsync(d => d.DoctorId == doctorId);
        }

        // ── Filtered queries ────────────────────────────────────────────

        public async Task<IEnumerable<Doctor>> GetByDepartmentAsync(int departmentId)
        {
            return await _dbSet
                .Include(d => d.Department)
                .Where(d => d.DepartmentId == departmentId)
                .OrderBy(d => d.FirstName)
                .ToListAsync();
        }

        public async Task<IEnumerable<Doctor>> GetBySpecializationAsync(string specialization)
        {
            return await _dbSet
                .Include(d => d.Department)
                .Where(d => d.Specialization != null && d.Specialization.Contains(specialization))
                .ToListAsync();
        }

        public async Task<IEnumerable<Doctor>> GetAvailableDoctorsAsync()
        {
            return await _dbSet
                .Include(d => d.Department)
                .Where(d => d.IsAvailable && d.IsActive)
                .OrderBy(d => d.FirstName)
                .ToListAsync();
        }

        public async Task<IEnumerable<Doctor>> SearchDoctorsAsync(string searchTerm)
        {
            var term = searchTerm.ToLower();
            return await _dbSet
                .Include(d => d.Department)
                .Where(d => d.FirstName.ToLower().Contains(term)
                         || d.LastName.ToLower().Contains(term)
                         || d.DoctorCode.ToLower().Contains(term)
                         || (d.Specialization != null && d.Specialization.ToLower().Contains(term)))
                .ToListAsync();
        }

        // ── Schedules ───────────────────────────────────────────────────

        public async Task<IEnumerable<DoctorSchedule>> GetSchedulesByDoctorAsync(int doctorId)
        {
            return await _context.DoctorSchedules
                .Include(s => s.Room)
                .Where(s => s.DoctorId == doctorId && s.IsActive)
                .OrderBy(s => s.DayOfWeek)
                .ThenBy(s => s.StartTime)
                .ToListAsync();
        }

        public async Task<DoctorSchedule?> GetScheduleByIdAsync(int scheduleId)
        {
            return await _context.DoctorSchedules
                .Include(s => s.Doctor)
                .Include(s => s.Room)
                .FirstOrDefaultAsync(s => s.ScheduleId == scheduleId);
        }

        public async Task AddScheduleAsync(DoctorSchedule schedule)
        {
            await _context.DoctorSchedules.AddAsync(schedule);
        }

        public void UpdateSchedule(DoctorSchedule schedule)
        {
            _context.DoctorSchedules.Update(schedule);
        }

        public void RemoveSchedule(DoctorSchedule schedule)
        {
            _context.DoctorSchedules.Remove(schedule);
        }
    }
}
