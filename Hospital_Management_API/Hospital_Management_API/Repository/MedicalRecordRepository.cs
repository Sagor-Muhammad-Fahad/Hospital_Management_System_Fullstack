using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Microsoft.EntityFrameworkCore;

namespace HMS.Repository
{
    public class MedicalRecordRepository : Repository<MedicalRecord>, IMedicalRecordRepository
    {
        public MedicalRecordRepository(ApplicationDbContext context) : base(context) { }

        // ── Medical records ─────────────────────────────────────────────

        public override async Task<IEnumerable<MedicalRecord>> GetAllAsync()
        {
            return await _dbSet
                .Include(r => r.Patient)
                .Include(r => r.Doctor)
                .OrderByDescending(r => r.VisitDate)
                .ToListAsync();
        }

        public async Task<MedicalRecord?> GetWithDetailsAsync(int recordId)
        {
            return await _dbSet
                .Include(r => r.Patient)
                .Include(r => r.Doctor)
                .Include(r => r.Appointment)
                .Include(r => r.Diagnoses)
                .Include(r => r.Prescriptions)
                    .ThenInclude(p => p.Items)
                        .ThenInclude(i => i.Medicine)
                .FirstOrDefaultAsync(r => r.RecordId == recordId);
        }

        public async Task<IEnumerable<MedicalRecord>> GetByPatientAsync(int patientId)
        {
            return await _dbSet
                .Include(r => r.Doctor)
                .Include(r => r.Diagnoses)
                .Where(r => r.PatientId == patientId)
                .OrderByDescending(r => r.VisitDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<MedicalRecord>> GetByDoctorAsync(int doctorId)
        {
            return await _dbSet
                .Include(r => r.Patient)
                .Include(r => r.Diagnoses)
                .Where(r => r.DoctorId == doctorId)
                .OrderByDescending(r => r.VisitDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<MedicalRecord>> GetByDateRangeAsync(DateTime from, DateTime to)
        {
            return await _dbSet
                .Include(r => r.Patient)
                .Include(r => r.Doctor)
                .Where(r => r.VisitDate.Date >= from.Date && r.VisitDate.Date <= to.Date)
                .OrderByDescending(r => r.VisitDate)
                .ToListAsync();
        }

        // ── Diagnoses ───────────────────────────────────────────────────

        public async Task<IEnumerable<Diagnosis>> GetDiagnosesByRecordAsync(int medicalRecordId)
        {
            return await _context.Diagnoses
                .Where(d => d.MedicalRecordId == medicalRecordId)
                .OrderByDescending(d => d.DiagnosedAt)
                .ToListAsync();
        }

        public async Task AddDiagnosisAsync(Diagnosis diagnosis)
        {
            await _context.Diagnoses.AddAsync(diagnosis);
        }

        public void UpdateDiagnosis(Diagnosis diagnosis)
        {
            _context.Diagnoses.Update(diagnosis);
        }

        public void RemoveDiagnosis(Diagnosis diagnosis)
        {
            _context.Diagnoses.Remove(diagnosis);
        }

        // ── Prescriptions ───────────────────────────────────────────────

        public async Task<Prescription?> GetPrescriptionByIdAsync(int prescriptionId)
        {
            return await _context.Prescriptions
                .Include(p => p.Patient)
                .Include(p => p.Doctor)
                .FirstOrDefaultAsync(p => p.PrescriptionId == prescriptionId);
        }

        public async Task<Prescription?> GetPrescriptionByCodeAsync(string prescriptionCode)
        {
            return await _context.Prescriptions
                .Include(p => p.Patient)
                .Include(p => p.Doctor)
                .FirstOrDefaultAsync(p => p.PrescriptionCode == prescriptionCode);
        }

        public async Task<Prescription?> GetPrescriptionWithItemsAsync(int prescriptionId)
        {
            return await _context.Prescriptions
                .Include(p => p.Patient)
                .Include(p => p.Doctor)
                .Include(p => p.Items)
                    .ThenInclude(i => i.Medicine)
                .FirstOrDefaultAsync(p => p.PrescriptionId == prescriptionId);
        }

        public async Task<IEnumerable<Prescription>> GetPrescriptionsByPatientAsync(int patientId)
        {
            return await _context.Prescriptions
                .Include(p => p.Doctor)
                .Include(p => p.Items)
                    .ThenInclude(i => i.Medicine)
                .Where(p => p.PatientId == patientId)
                .OrderByDescending(p => p.PrescriptionDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<Prescription>> GetPrescriptionsByDoctorAsync(int doctorId)
        {
            return await _context.Prescriptions
                .Include(p => p.Patient)
                .Where(p => p.DoctorId == doctorId)
                .OrderByDescending(p => p.PrescriptionDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<Prescription>> GetUndispensedPrescriptionsAsync()
        {
            return await _context.Prescriptions
                .Include(p => p.Patient)
                .Include(p => p.Doctor)
                .Include(p => p.Items)
                    .ThenInclude(i => i.Medicine)
                .Where(p => !p.IsDispensed)
                .OrderBy(p => p.PrescriptionDate)
                .ToListAsync();
        }

        public async Task AddPrescriptionAsync(Prescription prescription)
        {
            await _context.Prescriptions.AddAsync(prescription);
        }

        public void UpdatePrescription(Prescription prescription)
        {
            _context.Prescriptions.Update(prescription);
        }

        // ── Prescription items ──────────────────────────────────────────

        public async Task AddPrescriptionItemAsync(PrescriptionItem item)
        {
            await _context.PrescriptionItems.AddAsync(item);
        }

        public void RemovePrescriptionItem(PrescriptionItem item)
        {
            _context.PrescriptionItems.Remove(item);
        }
    }
}
