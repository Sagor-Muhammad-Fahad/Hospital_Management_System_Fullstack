using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Microsoft.EntityFrameworkCore;

namespace HMS.Repository
{
    public class PatientRepository : Repository<Patient>, IPatientRepository
    {
        public PatientRepository(ApplicationDbContext context) : base(context) { }

        public async Task<Patient?> GetByCodeAsync(string patientCode)
        {
            return await _dbSet.FirstOrDefaultAsync(p => p.PatientCode == patientCode);
        }

        public async Task<Patient?> GetByNIDAsync(string nidNumber)
        {
            return await _dbSet.FirstOrDefaultAsync(p => p.NIDNumber == nidNumber);
        }

        public async Task<Patient?> GetByPhoneAsync(string phoneNumber)
        {
            return await _dbSet.FirstOrDefaultAsync(p => p.PhoneNumber == phoneNumber);
        }

        public async Task<Patient?> GetByUserIdAsync(int userId)
        {
            return await _dbSet.FirstOrDefaultAsync(p => p.UserId == userId);
        }

        public async Task<Patient?> GetWithAppointmentsAsync(int patientId)
        {
            return await _dbSet
                .Include(p => p.Appointments)
                    .ThenInclude(a => a.Doctor)
                .Include(p => p.Appointments)
                    .ThenInclude(a => a.Department)
                .FirstOrDefaultAsync(p => p.PatientId == patientId);
        }

        public async Task<Patient?> GetWithMedicalRecordsAsync(int patientId)
        {
            return await _dbSet
                .Include(p => p.MedicalRecords)
                    .ThenInclude(r => r.Doctor)
                .Include(p => p.MedicalRecords)
                    .ThenInclude(r => r.Diagnoses)
                .FirstOrDefaultAsync(p => p.PatientId == patientId);
        }

        public async Task<Patient?> GetWithBillsAsync(int patientId)
        {
            return await _dbSet
                .Include(p => p.Bills)
                    .ThenInclude(b => b.Items)
                .Include(p => p.Bills)
                    .ThenInclude(b => b.Payments)
                .FirstOrDefaultAsync(p => p.PatientId == patientId);
        }

        public async Task<IEnumerable<Patient>> SearchPatientsAsync(string searchTerm)
        {
            var term = searchTerm.ToLower();
            return await _dbSet
                .Where(p => p.FirstName.ToLower().Contains(term)
                         || p.LastName.ToLower().Contains(term)
                         || p.PatientCode.ToLower().Contains(term)
                         || p.PhoneNumber.Contains(term)
                         || (p.NIDNumber != null && p.NIDNumber.Contains(term)))
                .OrderBy(p => p.FirstName)
                .ToListAsync();
        }

        public async Task<IEnumerable<Patient>> GetRecentPatientsAsync(int count = 20)
        {
            return await _dbSet
                .OrderByDescending(p => p.RegisteredAt)
                .Take(count)
                .ToListAsync();
        }
    }
}
