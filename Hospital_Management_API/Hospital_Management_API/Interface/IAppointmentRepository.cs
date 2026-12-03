using HMS.Data.Entities;

namespace HMS.Interface
{
    /// <summary>
    /// Repository contract for <see cref="Appointment"/> and <see cref="AppointmentToken"/>.
    /// </summary>
    public interface IAppointmentRepository : IRepository<Appointment>
    {
        // ── Appointment queries ─────────────────────────────────────────
        Task<Appointment?> GetByCodeAsync(string appointmentCode);
        Task<Appointment?> GetWithDetailsAsync(int appointmentId);
        Task<IEnumerable<Appointment>> GetByPatientAsync(int patientId);
        Task<IEnumerable<Appointment>> GetByDoctorAsync(int doctorId);
        Task<IEnumerable<Appointment>> GetByDateAsync(DateTime date);
        Task<IEnumerable<Appointment>> GetByDoctorAndDateAsync(int doctorId, DateTime date);
        Task<IEnumerable<Appointment>> GetByStatusAsync(AppointmentStatus status);
        Task<IEnumerable<Appointment>> GetTodaysAppointmentsAsync();

        // ── Token management ────────────────────────────────────────────
        Task<AppointmentToken?> GetTokenByAppointmentAsync(int appointmentId);
        Task<IEnumerable<AppointmentToken>> GetTokensByDoctorAndDateAsync(int doctorId, DateTime date);
        Task<int> GetNextTokenNumberAsync(int doctorId, DateTime date);
        Task AddTokenAsync(AppointmentToken token);
        void UpdateToken(AppointmentToken token);
    }
}
