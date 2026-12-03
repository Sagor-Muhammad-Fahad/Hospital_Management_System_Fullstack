using HMS.Data.Entities;

namespace HMS.Interface
{
    /// <summary>
    /// Application-level service responsible for creating and dispatching
    /// Notification records triggered by business events (appointments,
    /// patient registration, status changes, etc.).
    /// </summary>
    public interface INotificationService
    {
        /// <summary>Send a single in-app notification to a user.</summary>
        Task SendAsync(
            int userId,
            string title,
            string message,
            NotificationType type = NotificationType.General,
            string? referenceType = null,
            int? referenceId = null,
            string? messageBangla = null);

        /// <summary>Send the same notification to multiple users at once.</summary>
        Task SendBulkAsync(
            IEnumerable<int> userIds,
            string title,
            string message,
            NotificationType type = NotificationType.General,
            string? referenceType = null,
            int? referenceId = null,
            string? messageBangla = null);

        // ── Appointment lifecycle helpers ──────────────────────────────

        /// <summary>
        /// Fires when an appointment is booked. Notifies:
        ///   • The patient (if they have a linked User account).
        ///   • The doctor (linked User).
        ///   • All Admin users.
        /// </summary>
        Task OnAppointmentCreatedAsync(int appointmentId);

        /// <summary>
        /// Fires when an appointment status changes (Confirmed, Cancelled, Completed …).
        /// Notifies the patient and the doctor.
        /// </summary>
        Task OnAppointmentStatusChangedAsync(int appointmentId, string newStatus);

        // ── Patient registration helper ────────────────────────────────

        /// <summary>
        /// Fires when a new patient is registered. Notifies all Admin users.
        /// </summary>
        Task OnPatientRegisteredAsync(int patientId, string patientName);
    }
}
