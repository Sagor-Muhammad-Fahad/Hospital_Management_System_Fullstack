using HMS.Data.Entities;

namespace HMS.Interface
{
    /// <summary>
    /// Repository contract for <see cref="Doctor"/> and <see cref="DoctorSchedule"/>.
    /// </summary>
    public interface IDoctorRepository : IRepository<Doctor>
    {
        // ── Doctor lookups ──────────────────────────────────────────────
        Task<Doctor?> GetByCodeAsync(string doctorCode);
        Task<Doctor?> GetByBMDCAsync(string bmdcRegistrationNumber);
        Task<Doctor?> GetByUserIdAsync(int userId);
        Task<Doctor?> GetWithSchedulesAsync(int doctorId);
        Task<Doctor?> GetWithAppointmentsAsync(int doctorId);

        // ── Filtered queries ────────────────────────────────────────────
        Task<IEnumerable<Doctor>> GetByDepartmentAsync(int departmentId);
        Task<IEnumerable<Doctor>> GetBySpecializationAsync(string specialization);
        Task<IEnumerable<Doctor>> GetAvailableDoctorsAsync();
        Task<IEnumerable<Doctor>> SearchDoctorsAsync(string searchTerm);

        // ── Schedules ───────────────────────────────────────────────────
        Task<IEnumerable<DoctorSchedule>> GetSchedulesByDoctorAsync(int doctorId);
        Task<DoctorSchedule?> GetScheduleByIdAsync(int scheduleId);
        Task AddScheduleAsync(DoctorSchedule schedule);
        void UpdateSchedule(DoctorSchedule schedule);
        void RemoveSchedule(DoctorSchedule schedule);
    }
}
