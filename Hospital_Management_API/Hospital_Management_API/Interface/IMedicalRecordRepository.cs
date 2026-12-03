using HMS.Data.Entities;

namespace HMS.Interface
{
    /// <summary>
    /// Repository contract for <see cref="MedicalRecord"/>, <see cref="Diagnosis"/>,
    /// <see cref="Prescription"/>, and <see cref="PrescriptionItem"/>.
    /// </summary>
    public interface IMedicalRecordRepository : IRepository<MedicalRecord>
    {
        // ── Medical records ─────────────────────────────────────────────
        Task<MedicalRecord?> GetWithDetailsAsync(int recordId);
        Task<IEnumerable<MedicalRecord>> GetByPatientAsync(int patientId);
        Task<IEnumerable<MedicalRecord>> GetByDoctorAsync(int doctorId);
        Task<IEnumerable<MedicalRecord>> GetByDateRangeAsync(DateTime from, DateTime to);

        // ── Diagnoses ───────────────────────────────────────────────────
        Task<IEnumerable<Diagnosis>> GetDiagnosesByRecordAsync(int medicalRecordId);
        Task AddDiagnosisAsync(Diagnosis diagnosis);
        void UpdateDiagnosis(Diagnosis diagnosis);
        void RemoveDiagnosis(Diagnosis diagnosis);

        // ── Prescriptions ───────────────────────────────────────────────
        Task<Prescription?> GetPrescriptionByIdAsync(int prescriptionId);
        Task<Prescription?> GetPrescriptionByCodeAsync(string prescriptionCode);
        Task<Prescription?> GetPrescriptionWithItemsAsync(int prescriptionId);
        Task<IEnumerable<Prescription>> GetPrescriptionsByPatientAsync(int patientId);
        Task<IEnumerable<Prescription>> GetPrescriptionsByDoctorAsync(int doctorId);
        Task<IEnumerable<Prescription>> GetUndispensedPrescriptionsAsync();
        Task AddPrescriptionAsync(Prescription prescription);
        void UpdatePrescription(Prescription prescription);

        // ── Prescription items ──────────────────────────────────────────
        Task AddPrescriptionItemAsync(PrescriptionItem item);
        void RemovePrescriptionItem(PrescriptionItem item);
    }
}
