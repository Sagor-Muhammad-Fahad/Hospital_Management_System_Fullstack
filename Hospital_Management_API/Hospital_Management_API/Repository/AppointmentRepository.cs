using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Microsoft.EntityFrameworkCore;

namespace HMS.Repository
{
    public class AppointmentRepository : Repository<Appointment>, IAppointmentRepository
    {
        public AppointmentRepository(ApplicationDbContext context) : base(context) { }

        // ── Appointment queries ─────────────────────────────────────────

        public async Task<Appointment?> GetByCodeAsync(string appointmentCode)
        {
            return await _dbSet
                .Include(a => a.Patient)
                .Include(a => a.Doctor)
                .Include(a => a.Department)
                .FirstOrDefaultAsync(a => a.AppointmentCode == appointmentCode);
        }

        public async Task<Appointment?> GetWithDetailsAsync(int appointmentId)
        {
            return await _dbSet
                .Include(a => a.Patient)
                .Include(a => a.Doctor)
                .Include(a => a.Department)
                .Include(a => a.Schedule)
                .Include(a => a.Token)
                .Include(a => a.BookedByUser)
                .FirstOrDefaultAsync(a => a.AppointmentId == appointmentId);
        }

        public async Task<IEnumerable<Appointment>> GetByPatientAsync(int patientId)
        {
            return await _dbSet
                .Include(a => a.Doctor)
                .Include(a => a.Department)
                .Where(a => a.PatientId == patientId)
                .OrderByDescending(a => a.AppointmentDate)
                .ThenByDescending(a => a.AppointmentTime)
                .ToListAsync();
        }

        public async Task<IEnumerable<Appointment>> GetByDoctorAsync(int doctorId)
        {
            return await _dbSet
                .Include(a => a.Patient)
                .Include(a => a.Department)
                .Where(a => a.DoctorId == doctorId)
                .OrderByDescending(a => a.AppointmentDate)
                .ThenByDescending(a => a.AppointmentTime)
                .ToListAsync();
        }

        public async Task<IEnumerable<Appointment>> GetByDateAsync(DateTime date)
        {
            return await _dbSet
                .Include(a => a.Patient)
                .Include(a => a.Doctor)
                .Include(a => a.Department)
                .Where(a => a.AppointmentDate.Date == date.Date)
                .OrderBy(a => a.AppointmentTime)
                .ToListAsync();
        }

        public async Task<IEnumerable<Appointment>> GetByDoctorAndDateAsync(int doctorId, DateTime date)
        {
            return await _dbSet
                .Include(a => a.Patient)
                .Include(a => a.Token)
                .Where(a => a.DoctorId == doctorId && a.AppointmentDate.Date == date.Date)
                .OrderBy(a => a.AppointmentTime)
                .ToListAsync();
        }

        public async Task<IEnumerable<Appointment>> GetByStatusAsync(AppointmentStatus status)
        {
            return await _dbSet
                .Include(a => a.Patient)
                .Include(a => a.Doctor)
                .Where(a => a.Status == status)
                .OrderByDescending(a => a.AppointmentDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<Appointment>> GetTodaysAppointmentsAsync()
        {
            var today = DateTime.Today;
            return await _dbSet
                .Include(a => a.Patient)
                .Include(a => a.Doctor)
                .Include(a => a.Department)
                .Include(a => a.Token)
                .Where(a => a.AppointmentDate.Date == today)
                .OrderBy(a => a.AppointmentTime)
                .ToListAsync();
        }

        // ── Token management ────────────────────────────────────────────

        public async Task<AppointmentToken?> GetTokenByAppointmentAsync(int appointmentId)
        {
            return await _context.AppointmentTokens
                .Include(t => t.Appointment)
                .FirstOrDefaultAsync(t => t.AppointmentId == appointmentId);
        }

        public async Task<IEnumerable<AppointmentToken>> GetTokensByDoctorAndDateAsync(int doctorId, DateTime date)
        {
            return await _context.AppointmentTokens
                .Include(t => t.Appointment)
                    .ThenInclude(a => a.Patient)
                .Where(t => t.DoctorId == doctorId && t.TokenDate.Date == date.Date)
                .OrderBy(t => t.TokenNumber)
                .ToListAsync();
        }

        public async Task<int> GetNextTokenNumberAsync(int doctorId, DateTime date)
        {
            var maxToken = await _context.AppointmentTokens
                .Where(t => t.DoctorId == doctorId && t.TokenDate.Date == date.Date)
                .MaxAsync(t => (int?)t.TokenNumber);

            return (maxToken ?? 0) + 1;
        }

        public async Task AddTokenAsync(AppointmentToken token)
        {
            await _context.AppointmentTokens.AddAsync(token);
        }

        public void UpdateToken(AppointmentToken token)
        {
            _context.AppointmentTokens.Update(token);
        }
    }
}
