using System.Linq;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using HMS.Data.Entities;

namespace HMS.Data
{
    public class ApplicationDbContext : IdentityDbContext<User, Role, int, IdentityUserClaim<int>, UserRole, IdentityUserLogin<int>, IdentityRoleClaim<int>, IdentityUserToken<int>>
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

        // Identity & access control (Users, Roles, UserRoles are provided by IdentityDbContext)
        public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

        // Organization
        public DbSet<Department> Departments => Set<Department>();
        public DbSet<Doctor> Doctors => Set<Doctor>();
        public DbSet<DoctorSchedule> DoctorSchedules => Set<DoctorSchedule>();
        public DbSet<Room> Rooms => Set<Room>();
        public DbSet<Bed> Beds => Set<Bed>();

        // Patients & appointments
        public DbSet<Patient> Patients => Set<Patient>();
        public DbSet<Appointment> Appointments => Set<Appointment>();
        public DbSet<AppointmentToken> AppointmentTokens => Set<AppointmentToken>();

        // Clinical records
        public DbSet<MedicalRecord> MedicalRecords => Set<MedicalRecord>();
        public DbSet<Diagnosis> Diagnoses => Set<Diagnosis>();
        public DbSet<Prescription> Prescriptions => Set<Prescription>();
        public DbSet<PrescriptionItem> PrescriptionItems => Set<PrescriptionItem>();

        // Pharmacy
        public DbSet<MedicineCategory> MedicineCategories => Set<MedicineCategory>();
        public DbSet<Medicine> Medicines => Set<Medicine>();
        public DbSet<MedicineStock> MedicineStocks => Set<MedicineStock>();
        public DbSet<PharmacyOrder> PharmacyOrders => Set<PharmacyOrder>();
        public DbSet<PharmacyOrderItem> PharmacyOrderItems => Set<PharmacyOrderItem>();

        // Laboratory
        public DbSet<LabTest> LabTests => Set<LabTest>();
        public DbSet<LabOrder> LabOrders => Set<LabOrder>();
        public DbSet<LabOrderItem> LabOrderItems => Set<LabOrderItem>();
        public DbSet<LabResult> LabResults => Set<LabResult>();

        // Billing
        public DbSet<Bill> Bills => Set<Bill>();
        public DbSet<BillItem> BillItems => Set<BillItem>();
        public DbSet<Payment> Payments => Set<Payment>();

        // Ward / bed management
        public DbSet<BedAllocation> BedAllocations => Set<BedAllocation>();

        // System
        public DbSet<Notification> Notifications => Set<Notification>();
        public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
        public DbSet<FileAttachment> Files => Set<FileAttachment>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // ---------------------------------------------------------------------------
            // Identity table name mapping — use clean table names instead of AspNet* defaults
            // ---------------------------------------------------------------------------
            modelBuilder.Entity<User>().ToTable("Users");
            modelBuilder.Entity<Role>().ToTable("Roles");
            modelBuilder.Entity<UserRole>().ToTable("UserRoles");
            modelBuilder.Entity<IdentityUserClaim<int>>().ToTable("UserClaims");
            modelBuilder.Entity<IdentityUserLogin<int>>().ToTable("UserLogins");
            modelBuilder.Entity<IdentityRoleClaim<int>>().ToTable("RoleClaims");
            modelBuilder.Entity<IdentityUserToken<int>>().ToTable("UserTokens");

            // ---------------------------------------------------------------------------
            // Identity property constraints — override defaults to match the original schema
            // ---------------------------------------------------------------------------
            modelBuilder.Entity<User>().Property(u => u.UserName).IsRequired().HasMaxLength(50);
            modelBuilder.Entity<User>().Property(u => u.Email).IsRequired().HasMaxLength(100);
            modelBuilder.Entity<User>().Property(u => u.PhoneNumber).IsRequired().HasMaxLength(20);

            // ---------------------------------------------------------------------------
            // Safe default delete behavior.
            // A hub table like Patient/Doctor/User is reachable from many tables at once,
            // and SQL Server rejects a migration once the SAME table becomes reachable via
            // more than one cascade path. Default everything to Restrict, then opt back into
            // Cascade only for true parent-owns-child rows (line items, tokens, join rows).
            // ---------------------------------------------------------------------------
            foreach (var fk in modelBuilder.Model.GetEntityTypes().SelectMany(e => e.GetForeignKeys()))
            {
                fk.DeleteBehavior = DeleteBehavior.Restrict;
            }

            // ---------------------------------------------------------------------------
            // Table name mapping (class is "FileAttachment" to avoid clashing with System.IO.File)
            // ---------------------------------------------------------------------------
            modelBuilder.Entity<FileAttachment>().ToTable("Files");
            modelBuilder.Entity<LabOrderItem>().ToTable("LabOrderItems");

            // ---------------------------------------------------------------------------
            // Relationships that need explicit pairing (Department <-> Doctor is a genuine
            // two-way relationship: Doctor belongs to a Department, and a Department may
            // separately have one Doctor as its head) or an explicit Cascade override.
            // ---------------------------------------------------------------------------
            modelBuilder.Entity<Doctor>()
                .HasOne(d => d.Department)
                .WithMany(dep => dep.Doctors)
                .HasForeignKey(d => d.DepartmentId);

            modelBuilder.Entity<Doctor>()
                .HasOne(d => d.User)
                .WithOne(u => u.Doctor)
                .HasForeignKey<Doctor>(d => d.UserId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<Department>()
                .HasOne(d => d.HeadDoctor)
                .WithMany()
                .HasForeignKey(d => d.HeadDoctorId);

            // UserRole navigation properties (Identity base does not configure these)
            modelBuilder.Entity<UserRole>()
                .HasOne(ur => ur.User).WithMany(u => u.UserRoles).HasForeignKey(ur => ur.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<UserRole>()
                .HasOne(ur => ur.Role).WithMany(r => r.UserRoles).HasForeignKey(ur => ur.RoleId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<RefreshToken>()
                .HasOne(rt => rt.User).WithMany(u => u.RefreshTokens).HasForeignKey(rt => rt.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<AppointmentToken>()
                .HasOne(t => t.Appointment).WithOne(a => a.Token).HasForeignKey<AppointmentToken>(t => t.AppointmentId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Diagnosis>()
                .HasOne(dx => dx.MedicalRecord).WithMany(r => r.Diagnoses).HasForeignKey(dx => dx.MedicalRecordId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<PrescriptionItem>()
                .HasOne(i => i.Prescription).WithMany(p => p.Items).HasForeignKey(i => i.PrescriptionId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<PharmacyOrderItem>()
                .HasOne(i => i.PharmacyOrder).WithMany(o => o.Items).HasForeignKey(i => i.PharmacyOrderId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<BillItem>()
                .HasOne(i => i.Bill).WithMany(b => b.Items).HasForeignKey(i => i.BillId)
                .OnDelete(DeleteBehavior.Cascade);

            // LabOrder -> LabOrderItems (ON DELETE CASCADE)
            modelBuilder.Entity<LabOrderItem>()
                .HasOne(i => i.LabOrder).WithMany(o => o.Items).HasForeignKey(i => i.LabOrderId)
                .OnDelete(DeleteBehavior.Cascade);

            // LabTest -> LabOrderItems (Restrict)
            modelBuilder.Entity<LabOrderItem>()
                .HasOne(i => i.LabTest).WithMany(t => t.OrderItems).HasForeignKey(i => i.LabTestId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<LabResult>()
                .HasOne(r => r.LabOrder).WithMany(o => o.Results).HasForeignKey(r => r.LabOrderId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Notification>()
                .HasOne(n => n.User).WithMany(u => u.Notifications).HasForeignKey(n => n.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Bed>()
                .HasOne(b => b.Room).WithMany(r => r.Beds).HasForeignKey(b => b.RoomId)
                .OnDelete(DeleteBehavior.Cascade);

            // ---------------------------------------------------------------------------
            // Unique constraints — Identity already handles UserName, Email, Role.Name
            // via NormalizedUserName/NormalizedEmail/NormalizedName indexes
            // ---------------------------------------------------------------------------
            modelBuilder.Entity<User>().HasIndex(u => u.PhoneNumber).IsUnique();
            modelBuilder.Entity<RefreshToken>().HasIndex(rt => rt.Token).IsUnique();

            modelBuilder.Entity<Department>().HasIndex(d => d.DepartmentName).IsUnique();
            modelBuilder.Entity<Doctor>().HasIndex(d => d.DoctorCode).IsUnique();
            modelBuilder.Entity<Doctor>().HasIndex(d => d.BMDCRegistrationNumber).IsUnique();
            modelBuilder.Entity<Doctor>().HasIndex(d => d.UserId).IsUnique().HasFilter("[UserId] IS NOT NULL");
            modelBuilder.Entity<Room>().HasIndex(r => r.RoomNumber).IsUnique();
            modelBuilder.Entity<Bed>().HasIndex(b => new { b.RoomId, b.BedNumber }).IsUnique();

            modelBuilder.Entity<Patient>().HasIndex(p => p.PatientCode).IsUnique();
            modelBuilder.Entity<Patient>().HasIndex(p => p.NIDNumber).IsUnique();

            modelBuilder.Entity<Appointment>().HasIndex(a => a.AppointmentCode).IsUnique();
            modelBuilder.Entity<AppointmentToken>().HasIndex(t => t.AppointmentId).IsUnique();
            modelBuilder.Entity<AppointmentToken>().HasIndex(t => new { t.DoctorId, t.TokenDate, t.TokenNumber }).IsUnique();

            modelBuilder.Entity<Prescription>().HasIndex(p => p.PrescriptionCode).IsUnique();
            modelBuilder.Entity<MedicineCategory>().HasIndex(c => c.CategoryName).IsUnique();
            modelBuilder.Entity<MedicineStock>().HasIndex(s => new { s.MedicineId, s.BatchNumber }).IsUnique();

            modelBuilder.Entity<LabTest>().HasIndex(t => t.TestCode).IsUnique();
            modelBuilder.Entity<LabOrder>().HasIndex(o => o.LabOrderCode).IsUnique();

            modelBuilder.Entity<LabOrderItem>()
                .HasIndex(i => new { i.LabOrderId, i.LabTestId })
                .IsUnique()
                .HasDatabaseName("UQ_LabOrderItems");

            modelBuilder.Entity<PharmacyOrder>().HasIndex(o => o.OrderCode).IsUnique();
            modelBuilder.Entity<Bill>().HasIndex(b => b.BillCode).IsUnique();
            modelBuilder.Entity<Payment>().HasIndex(p => p.PaymentCode).IsUnique();

            // ---------------------------------------------------------------------------
            // Enum -> string conversions, so the raw table data stays human-readable
            // (matches the NVARCHAR + CHECK-constraint columns in the .sql script)
            // ---------------------------------------------------------------------------
            modelBuilder.Entity<Doctor>().Property(d => d.Gender).HasConversion<string>().HasMaxLength(10);
            modelBuilder.Entity<Patient>().Property(p => p.Gender).HasConversion<string>().HasMaxLength(10);
            modelBuilder.Entity<Patient>().Property(p => p.PresentDivision).HasConversion<string>().HasMaxLength(30);
            modelBuilder.Entity<Patient>().Property(p => p.PermanentDivision).HasConversion<string>().HasMaxLength(30);

            modelBuilder.Entity<Appointment>().Property(a => a.Status).HasConversion<string>().HasMaxLength(20);
            modelBuilder.Entity<Appointment>().Property(a => a.AppointmentType).HasConversion<string>().HasMaxLength(20);
            modelBuilder.Entity<AppointmentToken>().Property(t => t.Status).HasConversion<string>().HasMaxLength(20);

            modelBuilder.Entity<Diagnosis>().Property(d => d.DiagnosisType).HasConversion<string>().HasMaxLength(20);
            modelBuilder.Entity<Medicine>().Property(m => m.Form).HasConversion<string>().HasMaxLength(30);

            modelBuilder.Entity<PharmacyOrder>().Property(o => o.Status).HasConversion<string>().HasMaxLength(20);
            modelBuilder.Entity<LabOrder>().Property(o => o.Status).HasConversion<string>().HasMaxLength(20);
            modelBuilder.Entity<LabResult>().Property(r => r.Status).HasConversion<string>().HasMaxLength(20);

            // LabOrderItem (Status string, SQL default)
            modelBuilder.Entity<LabOrderItem>().Property(i => i.Status).HasMaxLength(20).HasDefaultValue("Ordered");
            modelBuilder.Entity<LabOrderItem>().Property(i => i.CreatedAt).HasDefaultValueSql("SYSUTCDATETIME()");

            modelBuilder.Entity<Bill>().Property(b => b.BillType).HasConversion<string>().HasMaxLength(20);
            modelBuilder.Entity<Bill>().Property(b => b.Status).HasConversion<string>().HasMaxLength(20);
            modelBuilder.Entity<BillItem>().Property(i => i.ItemType).HasConversion<string>().HasMaxLength(20);
            modelBuilder.Entity<Payment>().Property(p => p.PaymentMethod).HasConversion<string>().HasMaxLength(20);
            modelBuilder.Entity<Payment>().Property(p => p.Status).HasConversion<string>().HasMaxLength(20);

            modelBuilder.Entity<Room>().Property(r => r.RoomType).HasConversion<string>().HasMaxLength(30);
            modelBuilder.Entity<Bed>().Property(b => b.Status).HasConversion<string>().HasMaxLength(20);
            modelBuilder.Entity<BedAllocation>().Property(a => a.Status).HasConversion<string>().HasMaxLength(20);

            modelBuilder.Entity<Notification>().Property(n => n.Type).HasConversion<string>().HasMaxLength(30);
            modelBuilder.Entity<Notification>().Property(n => n.Channel).HasConversion<string>().HasMaxLength(10);

            // These two enums use a short DB code that doesn't match the C# member name 1:1,
            // so they need an explicit two-way mapping instead of a plain HasConversion<string>().
            modelBuilder.Entity<User>().Property(u => u.PreferredLanguage)
                .HasConversion(
                    v => v == PreferredLanguage.Bangla ? "bn" : "en",
                    v => v == "bn" ? PreferredLanguage.Bangla : PreferredLanguage.English)
                .HasMaxLength(5);

            modelBuilder.Entity<Patient>().Property(p => p.BloodGroup)
                .HasConversion(
                    v => ToBloodGroupCode(v),
                    v => FromBloodGroupCode(v))
                .HasMaxLength(5);

            modelBuilder.Entity<DoctorSchedule>().Property(s => s.DayOfWeek)
                .HasConversion(
                    v => ToDayOfWeekName(v),
                    v => FromDayOfWeekName(v))
                .HasMaxLength(15);

            // ---------------------------------------------------------------------------
            // Soft-delete query filters — deleted rows are hidden from every normal query
            // without the caller having to remember to filter IsDeleted manually.
            // ---------------------------------------------------------------------------
            modelBuilder.Entity<User>().HasQueryFilter(u => !u.IsDeleted);
            modelBuilder.Entity<Patient>().HasQueryFilter(p => !p.IsDeleted);
            modelBuilder.Entity<Doctor>().HasQueryFilter(d => !d.IsDeleted);
            modelBuilder.Entity<Department>().HasQueryFilter(d => !d.IsDeleted);
            modelBuilder.Entity<Medicine>().HasQueryFilter(m => !m.IsDeleted);
            modelBuilder.Entity<LabTest>().HasQueryFilter(t => !t.IsDeleted);
        }

        private static string ToDayOfWeekName(byte day) => day switch
        {
            0 => "Sunday",
            1 => "Monday",
            2 => "Tuesday",
            3 => "Wednesday",
            4 => "Thursday",
            5 => "Friday",
            6 => "Saturday",
            _ => "Sunday"
        };

        private static byte FromDayOfWeekName(string? name) => name?.Trim().ToLowerInvariant() switch
        {
            "sunday" or "0" => 0,
            "monday" or "1" => 1,
            "tuesday" or "2" => 2,
            "wednesday" or "3" => 3,
            "thursday" or "4" => 4,
            "friday" or "5" => 5,
            "saturday" or "6" => 6,
            _ => 0
        };

        private static string? ToBloodGroupCode(BloodGroup? group) => group switch
        {
            BloodGroup.APositive => "A+",
            BloodGroup.ANegative => "A-",
            BloodGroup.BPositive => "B+",
            BloodGroup.BNegative => "B-",
            BloodGroup.ABPositive => "AB+",
            BloodGroup.ABNegative => "AB-",
            BloodGroup.OPositive => "O+",
            BloodGroup.ONegative => "O-",
            _ => null
        };

        private static BloodGroup? FromBloodGroupCode(string? code) => code switch
        {
            "A+" => BloodGroup.APositive,
            "A-" => BloodGroup.ANegative,
            "B+" => BloodGroup.BPositive,
            "B-" => BloodGroup.BNegative,
            "AB+" => BloodGroup.ABPositive,
            "AB-" => BloodGroup.ABNegative,
            "O+" => BloodGroup.OPositive,
            "O-" => BloodGroup.ONegative,
            _ => null
        };
    }
}