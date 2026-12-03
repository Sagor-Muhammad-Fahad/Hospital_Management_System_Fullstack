using HMS.Data;
using HMS.Data.Entities;
using HMS.Interface;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HMS.Repository
{
    /// <summary>
    /// Handles creation of Notification records triggered by application events.
    /// Uses EF Core directly to efficiently query related entities in a single scope.
    /// </summary>
    public class NotificationService : INotificationService
    {
        private readonly ApplicationDbContext _db;
        private readonly UserManager<User> _userManager;

        public NotificationService(ApplicationDbContext db, UserManager<User> userManager)
        {
            _db = db;
            _userManager = userManager;
        }

        // ── Low-level helpers ────────────────────────────────────────────

        public async Task SendAsync(
            int userId,
            string title,
            string message,
            NotificationType type = NotificationType.General,
            string? referenceType = null,
            int? referenceId = null,
            string? messageBangla = null)
        {
            _db.Notifications.Add(new Notification
            {
                UserId       = userId,
                Title        = title,
                Message      = message,
                MessageBangla = messageBangla,
                Type         = type,
                Channel      = NotificationChannel.InApp,
                ReferenceType = referenceType,
                ReferenceId  = referenceId,
                SentAt       = DateTime.Now,
                CreatedAt    = DateTime.Now
            });
            await _db.SaveChangesAsync();
        }

        public async Task SendBulkAsync(
            IEnumerable<int> userIds,
            string title,
            string message,
            NotificationType type = NotificationType.General,
            string? referenceType = null,
            int? referenceId = null,
            string? messageBangla = null)
        {
            var now = DateTime.Now;
            var notifications = userIds.Distinct().Select(uid => new Notification
            {
                UserId        = uid,
                Title         = title,
                Message       = message,
                MessageBangla = messageBangla,
                Type          = type,
                Channel       = NotificationChannel.InApp,
                ReferenceType = referenceType,
                ReferenceId   = referenceId,
                SentAt        = now,
                CreatedAt     = now
            });
            _db.Notifications.AddRange(notifications);
            await _db.SaveChangesAsync();
        }

        // ── Business-event helpers ───────────────────────────────────────

        public async Task OnAppointmentCreatedAsync(int appointmentId)
        {
            // Load appointment with patient + doctor
            var appt = await _db.Appointments
                .Include(a => a.Patient)
                .Include(a => a.Doctor)
                .Include(a => a.Department)
                .FirstOrDefaultAsync(a => a.AppointmentId == appointmentId);

            if (appt == null) return;

            var recipients = new List<int>();
            var dateStr = appt.AppointmentDate.ToString("dd MMM yyyy");
            var timeStr = DateTime.Today.Add(appt.AppointmentTime).ToString("hh:mm tt");
            var doctorName = $"Dr. {appt.Doctor.FirstName} {appt.Doctor.LastName}";
            var deptName = appt.Department?.DepartmentName ?? string.Empty;

            // 1. Notify the patient (if they have a linked user account)
            if (appt.Patient.UserId.HasValue)
            {
                await SendAsync(
                    appt.Patient.UserId.Value,
                    "Appointment Booked",
                    $"Your appointment with {doctorName} ({deptName}) is confirmed for {dateStr} at {timeStr}.",
                    NotificationType.AppointmentReminder,
                    "Appointment", appointmentId,
                    $"আপনার অ্যাপয়েন্টমেন্ট {doctorName} ({deptName}) এর সাথে {dateStr} তারিখে {timeStr} সময়ে নিশ্চিত হয়েছে।");

                recipients.Add(appt.Patient.UserId.Value);
            }

            // 2. Notify the doctor (linked user)
            if (appt.Doctor.UserId.HasValue && appt.Doctor.UserId.Value > 0)
            {
                await SendAsync(
                    appt.Doctor.UserId.Value,
                    "New Appointment Scheduled",
                    $"A new appointment has been booked for patient {appt.Patient.FirstName} {appt.Patient.LastName} on {dateStr} at {timeStr}.",
                    NotificationType.AppointmentReminder,
                    "Appointment", appointmentId);

                recipients.Add(appt.Doctor.UserId.Value);
            }

            // 3. Notify all Admin users
            await NotifyAdminsAsync(
                "New Appointment Booked",
                $"Appointment booked: {appt.Patient.FirstName} {appt.Patient.LastName} → {doctorName} on {dateStr}.",
                NotificationType.AppointmentReminder,
                "Appointment", appointmentId,
                recipients);
        }

        public async Task OnAppointmentStatusChangedAsync(int appointmentId, string newStatus)
        {
            var appt = await _db.Appointments
                .Include(a => a.Patient)
                .Include(a => a.Doctor)
                .FirstOrDefaultAsync(a => a.AppointmentId == appointmentId);

            if (appt == null) return;

            var doctorName = $"Dr. {appt.Doctor.FirstName} {appt.Doctor.LastName}";
            var dateStr = appt.AppointmentDate.ToString("dd MMM yyyy");
            var recipients = new List<int>();

            // Determine message based on new status
            string title, message, messageBn;
            switch (newStatus.ToLower())
            {
                case "confirmed":
                    title     = "Appointment Confirmed";
                    message   = $"Your appointment with {doctorName} on {dateStr} has been confirmed.";
                    messageBn = $"{doctorName} এর সাথে {dateStr} তারিখের আপনার অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে।";
                    break;
                case "cancelled":
                    title     = "Appointment Cancelled";
                    message   = $"Your appointment with {doctorName} on {dateStr} has been cancelled.";
                    messageBn = $"{doctorName} এর সাথে {dateStr} তারিখের আপনার অ্যাপয়েন্টমেন্ট বাতিল হয়েছে।";
                    break;
                case "completed":
                    title     = "Appointment Completed";
                    message   = $"Your appointment with {doctorName} on {dateStr} has been completed. Thank you for visiting IsDBCare Hospital.";
                    messageBn = $"{doctorName} এর সাথে {dateStr} তারিখের আপনার অ্যাপয়েন্টমেন্ট সম্পন্ন হয়েছে। আইএসডিবি কেয়ার হাসপাতাল পরিদর্শনের জন্য ধন্যবাদ।";
                    break;
                default:
                    title     = "Appointment Updated";
                    message   = $"Your appointment with {doctorName} on {dateStr} status is now: {newStatus}.";
                    messageBn = string.Empty;
                    break;
            }

            // Notify patient
            if (appt.Patient.UserId.HasValue)
            {
                await SendAsync(appt.Patient.UserId.Value,
                    title, message, NotificationType.AppointmentReminder,
                    "Appointment", appointmentId, messageBn);
                recipients.Add(appt.Patient.UserId.Value);
            }

            // Notify doctor
            if (appt.Doctor.UserId.HasValue && appt.Doctor.UserId.Value > 0)
            {
                await SendAsync(appt.Doctor.UserId.Value,
                    title,
                    $"Appointment status updated to '{newStatus}' for patient {appt.Patient.FirstName} {appt.Patient.LastName} on {dateStr}.",
                    NotificationType.AppointmentReminder,
                    "Appointment", appointmentId);
                recipients.Add(appt.Doctor.UserId.Value);
            }
        }

        public async Task OnPatientRegisteredAsync(int patientId, string patientName)
        {
            await NotifyAdminsAsync(
                "New Patient Registered",
                $"A new patient has been registered: {patientName} (ID: {patientId}).",
                NotificationType.General,
                "Patient", patientId,
                new List<int>());
        }

        // ── Private helpers ──────────────────────────────────────────────

        /// <summary>
        /// Sends a notification to every user in the Admin role,
        /// excluding any user IDs already in <paramref name="exclude"/>.
        /// </summary>
        private async Task NotifyAdminsAsync(
            string title,
            string message,
            NotificationType type,
            string referenceType,
            int referenceId,
            IEnumerable<int> exclude)
        {
            var admins = await _userManager.GetUsersInRoleAsync("Admin");
            var excludeSet = new HashSet<int>(exclude);
            var adminIds = admins.Select(u => u.Id).Where(id => !excludeSet.Contains(id)).ToList();

            if (adminIds.Any())
            {
                await SendBulkAsync(adminIds, title, message, type, referenceType, referenceId);
            }
        }
    }
}
