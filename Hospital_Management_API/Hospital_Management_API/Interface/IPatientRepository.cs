using HMS.Data.Entities;

namespace HMS.Interface
{
    /// <summary>
    /// Repository contract for <see cref="Patient"/>.
    /// </summary>
    public interface IPatientRepository : IRepository<Patient>
    {
        Task<Patient?> GetByCodeAsync(string patientCode);
        Task<Patient?> GetByNIDAsync(string nidNumber);
        Task<Patient?> GetByPhoneAsync(string phoneNumber);
        Task<Patient?> GetByUserIdAsync(int userId);

        Task<Patient?> GetWithAppointmentsAsync(int patientId);
        Task<Patient?> GetWithMedicalRecordsAsync(int patientId);
        Task<Patient?> GetWithBillsAsync(int patientId);

        Task<IEnumerable<Patient>> SearchPatientsAsync(string searchTerm);
        Task<IEnumerable<Patient>> GetRecentPatientsAsync(int count = 20);
    }
}
