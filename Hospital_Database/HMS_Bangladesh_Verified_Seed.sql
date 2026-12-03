/* =====================================================================================
   HOSPITAL MANAGEMENT SYSTEM (HMS) — VERIFIED BANGLADESH DEMO SEED SCRIPT
   Target Server   : DESKTOP-IATB19C (SQL Server 17.0.1145.4 Enterprise Developer Edition)
   Target Database : [HMS_DB] (configured in appsettings.json; also accepts [HMS-DB])
   Mode            : Rerunnable / Idempotent, XACT_ABORT ON, Transaction + TRY/CATCH
   Instructions    :
     - Set @CommitChanges = 0 to run in ROLLBACK TEST MODE (verifies all inserts, counts,
       and business rules inside a transaction, then rolls back all changes).
     - Set @CommitChanges = 1 to run in COMMIT MODE on the verified development database.
   ===================================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;

-- Guard: Verify target database before any write
DECLARE @CurrentDbName NVARCHAR(128) = DB_NAME();
DECLARE @ServerEdition NVARCHAR(128) = CAST(SERVERPROPERTY('Edition') AS NVARCHAR(128));

IF @CurrentDbName NOT IN (N'HMS_DB', N'HMS-DB')
BEGIN
    RAISERROR(N'SAFETY GUARD FAILED: Current database is [%s]. Switch to [HMS_DB] (or [HMS-DB]) before running this seed script.', 16, 1, @CurrentDbName);
    RETURN;
END

IF @ServerEdition NOT LIKE N'%Developer%'
   AND @ServerEdition NOT LIKE N'%Express%'
BEGIN
    RAISERROR(N'SAFETY GUARD FAILED: Server edition is [%s] (not Developer/Express). Aborting seed execution.', 16, 1, @ServerEdition);
    RETURN;
END

DECLARE @CommitChanges BIT = 1; -- 0 = Rollback Test Mode, 1 = Commit Mode
DECLARE @NowUtc DATETIME2 = SYSUTCDATETIME();
DECLARE @Today DATE = CAST(GETDATE() AS DATE);

PRINT N'=====================================================================';
PRINT CONCAT(N'Target Server   : ', @@SERVERNAME, N' (', CAST(SERVERPROPERTY('Edition') AS NVARCHAR(100)), N')');
PRINT CONCAT(N'Target Database : [', DB_NAME(), N']');
PRINT CONCAT(N'Execution Mode  : ', CASE WHEN @CommitChanges = 1 THEN N'COMMIT MODE' ELSE N'ROLLBACK TEST MODE' END);
PRINT N'=====================================================================';

BEGIN TRY
    BEGIN TRANSACTION;

    /* -------------------------------------------------------------------------
       0. CAPTURE PRE-SEED ROW COUNTS FOR ALL 36 TABLES
       ------------------------------------------------------------------------- */
    DECLARE @RowCounts TABLE (
        TableName   NVARCHAR(128) PRIMARY KEY,
        BeforeCount INT NOT NULL,
        AfterCount  INT NULL
    );

    INSERT INTO @RowCounts (TableName, BeforeCount)
    SELECT t.name, SUM(p.rows)
    FROM sys.tables t
    INNER JOIN sys.partitions p ON p.object_id = t.object_id AND p.index_id IN (0, 1)
    GROUP BY t.name;

    /* -------------------------------------------------------------------------
       1. RESOLVE EXISTING ROLES & ADMIN USER (PRESERVE EXISTING RECORDS)
       ------------------------------------------------------------------------- */
    DECLARE @RoleAdminId        INT = (SELECT Id FROM dbo.Roles WHERE NormalizedName = N'ADMIN');
    DECLARE @RoleDoctorId       INT = (SELECT Id FROM dbo.Roles WHERE NormalizedName = N'DOCTOR');
    DECLARE @RolePatientId      INT = (SELECT Id FROM dbo.Roles WHERE NormalizedName = N'PATIENT');
    DECLARE @RoleReceptionistId INT = (SELECT Id FROM dbo.Roles WHERE NormalizedName = N'RECEPTIONIST');
    DECLARE @RolePharmacistId   INT = (SELECT Id FROM dbo.Roles WHERE NormalizedName = N'PHARMACIST');
    DECLARE @RoleLabTechId      INT = (SELECT Id FROM dbo.Roles WHERE NormalizedName = N'LABTECHNICIAN');
    DECLARE @RoleNurseId        INT = (SELECT Id FROM dbo.Roles WHERE NormalizedName = N'NURSE');
    DECLARE @RoleAccountantId   INT = (SELECT Id FROM dbo.Roles WHERE NormalizedName = N'ACCOUNTANT');

    IF @RoleAdminId IS NULL OR @RoleDoctorId IS NULL OR @RoleReceptionistId IS NULL
       OR @RolePharmacistId IS NULL OR @RoleLabTechId IS NULL OR @RoleAccountantId IS NULL
    BEGIN
        THROW 50001, N'Required system roles are missing in dbo.Roles.', 1;
    END

    DECLARE @AdminUserId INT = ISNULL(
        (SELECT Id FROM dbo.Users WHERE UserName = N'Fardin'),
        (SELECT TOP 1 Id FROM dbo.Users ORDER BY Id)
    );

    /* -------------------------------------------------------------------------
       2. SEED DEMO USERS (10 DOCTOR ACCOUNTS + 4 STAFF ACCOUNTS = 14 NEW, 15 TOTAL)
          - Required because Doctors.UserId is NOT NULL with unique index IX_Doctors_UserId.
          - Uses non-routable .invalid emails, PasswordHash = NULL, LockoutEnabled = 1,
            and synthetic 01700000xxx phones so no real credentials or phones are used.
       ------------------------------------------------------------------------- */
    DECLARE @SeedUsers TABLE (
        UserName          NVARCHAR(50)  PRIMARY KEY,
        Email             NVARCHAR(100) NOT NULL,
        PhoneNumber       NVARCHAR(11)  NOT NULL,
        PreferredLanguage NVARCHAR(5)   NOT NULL,
        RoleId            INT           NOT NULL
    );

    INSERT INTO @SeedUsers (UserName, Email, PhoneNumber, PreferredLanguage, RoleId) VALUES
    (N'dr.majumder.demo',      N'dr.majumder.demo@hms-bd.invalid',      N'01700000101', N'bn', @RoleDoctorId),
    (N'dr.quazideen.demo',     N'dr.quazideen.demo@hms-bd.invalid',     N'01700000102', N'bn', @RoleDoctorId),
    (N'dr.abmabdullah.demo',   N'dr.abmabdullah.demo@hms-bd.invalid',   N'01700000103', N'bn', @RoleDoctorId),
    (N'dr.prangopal.demo',     N'dr.prangopal.demo@hms-bd.invalid',     N'01700000104', N'bn', @RoleDoctorId),
    (N'dr.sayeba.demo',        N'dr.sayeba.demo@hms-bd.invalid',        N'01700000105', N'bn', @RoleDoctorId),
    (N'dr.shwapnil.demo',      N'dr.shwapnil.demo@hms-bd.invalid',      N'01700000106', N'bn', @RoleDoctorId),
    (N'dr.shahidullah.demo',   N'dr.shahidullah.demo@hms-bd.invalid',   N'01700000107', N'bn', @RoleDoctorId),
    (N'dr.amjadhossain.demo',  N'dr.amjadhossain.demo@hms-bd.invalid',  N'01700000108', N'bn', @RoleDoctorId),
    (N'dr.harunrashid.demo',   N'dr.harunrashid.demo@hms-bd.invalid',   N'01700000109', N'bn', @RoleDoctorId),
    (N'dr.kanakbarua.demo',    N'dr.kanakbarua.demo@hms-bd.invalid',    N'01700000110', N'bn', @RoleDoctorId),
    (N'reception.desk.demo',   N'reception.desk.demo@hms-bd.invalid',   N'01700000111', N'bn', @RoleReceptionistId),
    (N'pharmacy.desk.demo',    N'pharmacy.desk.demo@hms-bd.invalid',    N'01700000112', N'bn', @RolePharmacistId),
    (N'lab.tech.demo',         N'lab.tech.demo@hms-bd.invalid',         N'01700000113', N'bn', @RoleLabTechId),
    (N'accounts.desk.demo',    N'accounts.desk.demo@hms-bd.invalid',    N'01700000114', N'en', @RoleAccountantId);

    INSERT INTO dbo.Users (
        PreferredLanguage, IsActive, IsDeleted, DeletedAt, LastLoginAt, CreatedAt, UpdatedAt,
        UserName, NormalizedUserName, Email, NormalizedEmail, EmailConfirmed,
        PasswordHash, SecurityStamp, ConcurrencyStamp, PhoneNumber,
        PhoneNumberConfirmed, TwoFactorEnabled, LockoutEnd, LockoutEnabled, AccessFailedCount
    )
    SELECT
        su.PreferredLanguage, 1, 0, NULL, NULL, @NowUtc, NULL,
        su.UserName, UPPER(su.UserName), su.Email, UPPER(su.Email), 1,
        NULL, CAST(NEWID() AS NVARCHAR(36)), CAST(NEWID() AS NVARCHAR(36)), su.PhoneNumber,
        0, 0, NULL, 1, 0
    FROM @SeedUsers su
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Users u
        WHERE u.NormalizedUserName = UPPER(su.UserName)
           OR u.PhoneNumber = su.PhoneNumber
    );

    -- Assign UserRoles for each seeded user
    INSERT INTO dbo.UserRoles (UserId, RoleId, AssignedAt)
    SELECT u.Id, su.RoleId, @NowUtc
    FROM @SeedUsers su
    INNER JOIN dbo.Users u ON u.NormalizedUserName = UPPER(su.UserName)
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.UserRoles ur
        WHERE ur.UserId = u.Id AND ur.RoleId = su.RoleId
    );

    DECLARE @ReceptionUserId  INT = (SELECT Id FROM dbo.Users WHERE NormalizedUserName = N'RECEPTION.DESK.DEMO');
    DECLARE @PharmacistUserId INT = (SELECT Id FROM dbo.Users WHERE NormalizedUserName = N'PHARMACY.DESK.DEMO');
    DECLARE @LabTechUserId    INT = (SELECT Id FROM dbo.Users WHERE NormalizedUserName = N'LAB.TECH.DEMO');
    DECLARE @AccountantUserId INT = (SELECT Id FROM dbo.Users WHERE NormalizedUserName = N'ACCOUNTS.DESK.DEMO');

    /* -------------------------------------------------------------------------
       3. SEED 10 CLINICAL DEPARTMENTS
       ------------------------------------------------------------------------- */
    DECLARE @SeedDepts TABLE (
        DepartmentName NVARCHAR(100) PRIMARY KEY,
        Description    NVARCHAR(300) NOT NULL,
        FloorNumber    NVARCHAR(10)  NOT NULL,
        LeadDoctorCode NVARCHAR(20)  NOT NULL
    );

    INSERT INTO @SeedDepts (DepartmentName, Description, FloorNumber, LeadDoctorCode) VALUES
    (N'Cardiology',                    N'Clinical & Interventional Cardiology, CCU, Echocardiography & Heart Failure Care', N'2', N'DOC-1001'),
    (N'Neurology',                     N'Stroke Unit, Epilepsy, Movement Disorders, Neurophysiology & Headache Clinic',     N'4', N'DOC-1002'),
    (N'Internal Medicine',             N'Comprehensive Adult Medicine, Infectious Diseases & Multisystem Diagnostics',       N'1', N'DOC-1003'),
    (N'ENT & Head-Neck Surgery',       N'Otolaryngology, Audiology, Micro-Ear Surgery & Head-Neck Oncology',                N'4', N'DOC-1004'),
    (N'Obstetrics & Gynaecology',      N'Antenatal Care, High-Risk Pregnancy, Maternal-Fetal Health & Fistula Surgery',     N'3', N'DOC-1005'),
    (N'Hepatology & Gastroenterology', N'Liver Diseases, Viral Hepatitis, Cirrhosis, Endoscopy & Pancreatobiliary Care',    N'5', N'DOC-1006'),
    (N'Pediatrics & Neonatology',      N'Newborn Intensive Care (NICU), Child Health, Immunization & Growth Monitoring',    N'3', N'DOC-1007'),
    (N'Orthopedics & Trauma Surgery',  N'Joint Replacement (Arthroplasty), Fracture Management, Spine & Sports Trauma',     N'2', N'DOC-1008'),
    (N'Nephrology & Kidney Diseases',  N'Chronic Kidney Disease, Hemodialysis, CAPD & Renal Transplant Follow-up',          N'5', N'DOC-1009'),
    (N'Neurosurgery',                  N'Microneurosurgery, Brain Tumor, Cerebrovascular & Complex Spine Surgery',          N'6', N'DOC-1010');

    INSERT INTO dbo.Departments (
        DepartmentName, Description, FloorNumber, HeadDoctorId, IsActive, IsDeleted, DeletedAt, CreatedAt
    )
    SELECT sd.DepartmentName, sd.Description, sd.FloorNumber, NULL, 1, 0, NULL, @NowUtc
    FROM @SeedDepts sd
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Departments d WHERE d.DepartmentName = sd.DepartmentName
    );

    /* -------------------------------------------------------------------------
       4. SEED 10 VERIFIED BANGLADESHI DOCTORS
          - Uses verified public professional names, specialties, qualifications,
            and institutional affiliations.
          - Uses DEMO-BMDC-1001..1010 placeholders for the mandatory unique BMDC
            column so no unverified registration number is attributed.
          - Fees, phones, emails, and schedules are demo values only.
       ------------------------------------------------------------------------- */
    DECLARE @SeedDoctors TABLE (
        DoctorCode              NVARCHAR(20)  PRIMARY KEY,
        UserName                NVARCHAR(50)  NOT NULL,
        FirstName               NVARCHAR(100) NOT NULL,
        LastName                NVARCHAR(100) NOT NULL,
        FirstNameBangla         NVARCHAR(100) NOT NULL,
        LastNameBangla          NVARCHAR(100) NOT NULL,
        Gender                  NVARCHAR(10)  NOT NULL,
        BMDCRegistrationNumber  NVARCHAR(20)  NOT NULL,
        Designation             NVARCHAR(100) NOT NULL,
        Qualification           NVARCHAR(300) NOT NULL,
        DepartmentName          NVARCHAR(100) NOT NULL,
        Specialization          NVARCHAR(200) NOT NULL,
        YearsOfExperience       INT           NOT NULL,
        GovtHospitalAffiliation NVARCHAR(200) NOT NULL,
        ConsultationFee         DECIMAL(10,2) NOT NULL,
        FollowUpFee             DECIMAL(10,2) NOT NULL,
        PhoneNumber             NVARCHAR(15)  NOT NULL,
        Email                   NVARCHAR(100) NOT NULL,
        JoiningDate             DATETIME2     NOT NULL,
        Bio                     NVARCHAR(MAX) NOT NULL,
        ProfileImageUrl         NVARCHAR(500) NOT NULL
    );

    INSERT INTO @SeedDoctors VALUES
    (N'DOC-1001', N'dr.majumder.demo',
     N'Prof. Dr. M. Abdullah Al Shafi', N'Majumder', N'অধ্যাপক ডা. এম আব্দুল্লাহ আল শাফী', N'মজুমদার',
     N'Male', N'DEMO-BMDC-1001',
     N'Former Director & Professor of Cardiology',
     N'MBBS, D-Card, MD (Cardiology), FRCP, FACC, FESC',
     N'Cardiology', N'Clinical & Preventive Cardiology', 38,
     N'National Institute of Cardiovascular Diseases (NICVD)',
     1500.00, 1000.00, N'01700000101', N'dr.majumder.demo@hms-bd.invalid', '2018-01-15',
     N'Verified public profile: Former Director & Professor at NICVD and Senior Consultant Cardiologist. Schedule and fee values in this database represent fictional demo scenarios.',
     N'/images/doctor-male-nolook.svg'),

    (N'DOC-1002', N'dr.quazideen.demo',
     N'Prof. Dr. Quazi Deen', N'Mohammad', N'অধ্যাপক ডা. কাজী দীন', N'মোহাম্মদ',
     N'Male', N'DEMO-BMDC-1002',
     N'Founding Director & Professor of Neurology',
     N'MBBS, FCPS (Medicine), MD (Neurology), Fellow in Neurology (USA)',
     N'Neurology', N'Clinical Neurology, Stroke & Epilepsy', 42,
     N'National Institute of Neurosciences & Hospital (NINS)',
     1500.00, 1000.00, N'01700000102', N'dr.quazideen.demo@hms-bd.invalid', '2017-03-10',
     N'Verified public profile: Founding Director of NINS, former Principal of Dhaka Medical College, and Fellow of Bangladesh Academy of Sciences. Schedule and fee values are demo scenarios.',
     N'/images/doctor-male-nolook.svg'),

    (N'DOC-1003', N'dr.abmabdullah.demo',
     N'Prof. Dr. ABM', N'Abdullah', N'অধ্যাপক ডা. এ বি এম', N'আব্দুল্লাহ',
     N'Male', N'DEMO-BMDC-1003',
     N'Emeritus Professor of Medicine',
     N'MBBS (DMC), MRCP (UK), FRCP (Edin)',
     N'Internal Medicine', N'Internal Medicine & Clinical Diagnosis', 44,
     N'Bangabandhu Sheikh Mujib Medical University (BSMMU)',
     1500.00, 1000.00, N'01700000103', N'dr.abmabdullah.demo@hms-bd.invalid', '2016-07-01',
     N'Verified public profile: Emeritus Professor and former Dean of the Faculty of Medicine at BSMMU. Schedule and fee values in this database represent fictional demo scenarios.',
     N'/images/doctor-male-nolook.svg'),

    (N'DOC-1004', N'dr.prangopal.demo',
     N'Prof. Dr. Pran Gopal', N'Datta', N'অধ্যাপক ডা. প্রাণ গোপাল', N'দত্ত',
     N'Male', N'DEMO-BMDC-1004',
     N'Former Vice-Chancellor & Professor of ENT',
     N'MBBS, MCPS, ACORL, PhD, MSc (Audiology, UK), FCPS (ENT), FRCS (Glasgow)',
     N'ENT & Head-Neck Surgery', N'Otolaryngology, Audiology & Head-Neck Surgery', 43,
     N'Bangabandhu Sheikh Mujib Medical University (BSMMU)',
     1500.00, 1000.00, N'01700000104', N'dr.prangopal.demo@hms-bd.invalid', '2016-11-20',
     N'Verified public profile: Former Vice-Chancellor and Chairman of Otolaryngology-Head & Neck Surgery at BSMMU. Schedule and fee values represent fictional demo scenarios.',
     N'/images/doctor-male-nolook.svg'),

    (N'DOC-1005', N'dr.sayeba.demo',
     N'Prof. Dr. Sayeba', N'Akhter', N'অধ্যাপক ডা. সায়েবা', N'আখতার',
     N'Female', N'DEMO-BMDC-1005',
     N'Former Professor & Head of Obstetrics & Gynaecology',
     N'MBBS, FCPS (Obs & Gynae), FRCOG (UK), FICMCH, DRH (UK)',
     N'Obstetrics & Gynaecology', N'Maternal Health, Postpartum Hemorrhage & Fistula Surgery', 41,
     N'Dhaka Medical College Hospital (DMCH)',
     1200.00, 800.00, N'01700000105', N'dr.sayeba.demo@hms-bd.invalid', '2017-05-12',
     N'Verified public profile: Former Professor & Head of Obstetrics & Gynaecology at DMCH and pioneer of uterine balloon tamponade. Schedule and fee values represent fictional demo scenarios.',
     N'/images/doctor-female-nolook.svg'),

    (N'DOC-1006', N'dr.shwapnil.demo',
     N'Prof. Dr. Mamun Al Mahtab', N'Shwapnil', N'অধ্যাপক ডা. মামুন আল মাহতাব', N'স্বপ্নীল',
     N'Male', N'DEMO-BMDC-1006',
     N'Professor & Head of Interventional Hepatology Division',
     N'MBBS, MSc (Gastro, London), MD (Hepatology), PhD, FACG (USA), FRCP (London)',
     N'Hepatology & Gastroenterology', N'Hepatology, Viral Hepatitis & Interventional Endoscopy', 28,
     N'Bangabandhu Sheikh Mujib Medical University (BSMMU)',
     1200.00, 800.00, N'01700000106', N'dr.shwapnil.demo@hms-bd.invalid', '2018-09-01',
     N'Verified public profile: Professor and Head of Interventional Hepatology Division at BSMMU and Fellow of Bangladesh Academy of Sciences. Schedule and fee values represent demo scenarios.',
     N'/images/doctor-male-nolook.svg'),

    (N'DOC-1007', N'dr.shahidullah.demo',
     N'Prof. Dr. Mohammod', N'Shahidullah', N'অধ্যাপক ডা. মোহাম্মদ', N'সহিদুল্লা',
     N'Male', N'DEMO-BMDC-1007',
     N'Former Professor & Chairman of Neonatology',
     N'MBBS, FCPS (Paediatrics)',
     N'Pediatrics & Neonatology', N'Neonatology, Newborn Intensive Care & Child Health', 37,
     N'Bangabandhu Sheikh Mujib Medical University (BSMMU)',
     1200.00, 800.00, N'01700000107', N'dr.shahidullah.demo@hms-bd.invalid', '2018-04-18',
     N'Verified public profile: Former Professor & Chairman of Neonatology and Pro-VC at BSMMU. Schedule and fee values in this database represent fictional demo scenarios.',
     N'/images/doctor-male-nolook.svg'),

    (N'DOC-1008', N'dr.amjadhossain.demo',
     N'Prof. Dr. M. Amjad', N'Hossain', N'অধ্যাপক ডা. এম আমজাদ', N'হোসেন',
     N'Male', N'DEMO-BMDC-1008',
     N'Chief Consultant & Ex-Professor of Orthopedic Surgery',
     N'MBBS, MS (Ortho), AO Fellow (Germany)',
     N'Orthopedics & Trauma Surgery', N'Total Hip & Knee Arthroplasty and Orthopedic Trauma', 39,
     N'Dhaka Medical College Hospital (DMCH)',
     1200.00, 800.00, N'01700000108', N'dr.amjadhossain.demo@hms-bd.invalid', '2018-10-10',
     N'Verified public profile: Ex-Professor & Head of Orthopedic Surgery at DMCH and Chief Consultant in arthroplasty. Schedule and fee values represent fictional demo scenarios.',
     N'/images/doctor-male-nolook.svg'),

    (N'DOC-1009', N'dr.harunrashid.demo',
     N'Prof. Dr. Harun-Ur', N'Rashid', N'অধ্যাপক ডা. হারুন-অর', N'রশিদ',
     N'Male', N'DEMO-BMDC-1009',
     N'Founder President & Professor of Nephrology',
     N'MBBS, FCPS, MD (Nephrology), PhD (UK), FRCP',
     N'Nephrology & Kidney Diseases', N'Clinical Nephrology, Dialysis & Kidney Transplantation', 43,
     N'Bangabandhu Sheikh Mujib Medical University (BSMMU)',
     1500.00, 1000.00, N'01700000109', N'dr.harunrashid.demo@hms-bd.invalid', '2017-08-05',
     N'Verified public profile: Founder President of Kidney Foundation Hospital and Research Institute and former Professor of Nephrology at IPGMR/BSMMU. Demo schedule and fee scenarios.',
     N'/images/doctor-male-nolook.svg'),

    (N'DOC-1010', N'dr.kanakbarua.demo',
     N'Prof. Dr. Kanak Kanti', N'Barua', N'অধ্যাপক ডা. কনক কান্তি', N'বড়ুয়া',
     N'Male', N'DEMO-BMDC-1010',
     N'Former Vice-Chancellor & Chairman of Neurosurgery',
     N'MBBS (DMC), FCPS (Surgery), MS (Neurosurgery), PhD (Japan), FICS',
     N'Neurosurgery', N'Brain Tumor, Cerebrovascular & Complex Spine Neurosurgery', 40,
     N'Bangabandhu Sheikh Mujib Medical University (BSMMU)',
     1500.00, 1000.00, N'01700000110', N'dr.kanakbarua.demo@hms-bd.invalid', '2017-12-01',
     N'Verified public profile: Former Vice-Chancellor and Chairman of Neurosurgery at BSMMU and former President of BCPS. Schedule and fee values represent fictional demo scenarios.',
     N'/images/doctor-male-nolook.svg');

    INSERT INTO dbo.Doctors (
        UserId, DoctorCode, FirstName, LastName, FirstNameBangla, LastNameBangla,
        Gender, BMDCRegistrationNumber, Designation, Qualification, DepartmentId,
        Specialization, YearsOfExperience, ConsultationFee, FollowUpFee,
        PhoneNumber, Email, JoiningDate, IsAvailable, Bio,
        ProfileImageUrl, GovtHospitalAffiliation, IsActive, IsDeleted, DeletedAt, CreatedAt
    )
    SELECT
        u.Id, sd.DoctorCode, sd.FirstName, sd.LastName, sd.FirstNameBangla, sd.LastNameBangla,
        sd.Gender, sd.BMDCRegistrationNumber, sd.Designation, sd.Qualification, dep.DepartmentId,
        sd.Specialization, sd.YearsOfExperience, sd.ConsultationFee, sd.FollowUpFee,
        sd.PhoneNumber, sd.Email, sd.JoiningDate, 1, sd.Bio,
        sd.ProfileImageUrl, sd.GovtHospitalAffiliation, 1, 0, NULL, @NowUtc
    FROM @SeedDoctors sd
    INNER JOIN dbo.Users u ON u.NormalizedUserName = UPPER(sd.UserName)
    INNER JOIN dbo.Departments dep ON dep.DepartmentName = sd.DepartmentName
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Doctors d
        WHERE d.DoctorCode = sd.DoctorCode
           OR d.BMDCRegistrationNumber = sd.BMDCRegistrationNumber
           OR d.UserId = u.Id
    );

    -- Link HeadDoctorId on Departments to each department's verified lead doctor
    UPDATE dep
    SET dep.HeadDoctorId = doc.DoctorId
    FROM dbo.Departments dep
    INNER JOIN @SeedDepts sd ON sd.DepartmentName = dep.DepartmentName
    INNER JOIN dbo.Doctors doc ON doc.DoctorCode = sd.LeadDoctorCode
    WHERE dep.HeadDoctorId IS NULL;

    /* -------------------------------------------------------------------------
       5. SEED 12 HOSPITAL ROOMS (CHAMBERS, WARDS, CABINS, ICU, HDU, OT)
       ------------------------------------------------------------------------- */
    DECLARE @SeedRooms TABLE (
        RoomNumber        NVARCHAR(20)  PRIMARY KEY,
        RoomType          NVARCHAR(30)  NOT NULL,
        FloorNumber       NVARCHAR(10)  NOT NULL,
        DepartmentName    NVARCHAR(100) NOT NULL,
        Capacity          INT           NOT NULL,
        DailyChargeAmount DECIMAL(10,2) NOT NULL
    );

    INSERT INTO @SeedRooms VALUES
    (N'CHM-101', N'Chamber',          N'1', N'Internal Medicine',             1,     0.00),
    (N'CHM-201', N'Chamber',          N'2', N'Cardiology',                    1,     0.00),
    (N'W-101',   N'General',          N'1', N'Internal Medicine',             6,  1200.00),
    (N'W-202',   N'General',          N'2', N'Orthopedics & Trauma Surgery',  6,  1500.00),
    (N'W-301',   N'General',          N'3', N'Pediatrics & Neonatology',      6,  1500.00),
    (N'CAB-201', N'Cabin',            N'2', N'Cardiology',                    1,  4500.00),
    (N'CAB-301', N'Cabin',            N'3', N'Obstetrics & Gynaecology',      1,  4000.00),
    (N'CAB-501', N'Cabin',            N'5', N'Hepatology & Gastroenterology', 1,  4200.00),
    (N'HDU-502', N'HDU',              N'5', N'Nephrology & Kidney Diseases',  4,  6500.00),
    (N'ICU-205', N'ICU',              N'2', N'Cardiology',                    4,  9500.00),
    (N'ICU-401', N'ICU',              N'4', N'Neurology',                     4, 10000.00),
    (N'OT-601',  N'OperationTheatre', N'6', N'Neurosurgery',                  2, 15000.00);

    INSERT INTO dbo.Rooms (
        RoomNumber, RoomType, FloorNumber, DepartmentId, Capacity, DailyChargeAmount, IsActive
    )
    SELECT sr.RoomNumber, sr.RoomType, sr.FloorNumber, dep.DepartmentId, sr.Capacity, sr.DailyChargeAmount, 1
    FROM @SeedRooms sr
    INNER JOIN dbo.Departments dep ON dep.DepartmentName = sr.DepartmentName
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Rooms r WHERE r.RoomNumber = sr.RoomNumber
    );

    /* -------------------------------------------------------------------------
       6. SEED 14 DOCTOR SCHEDULES (DEMO OPD CONSULTATION SLOTS)
          - DayOfWeek stored as English weekday names ('Saturday'..'Thursday')
            so both Angular and React home schedule components render properly.
       ------------------------------------------------------------------------- */
    DECLARE @SeedSchedules TABLE (
        DoctorCode          NVARCHAR(20) NOT NULL,
        DayOfWeek           NVARCHAR(15) NOT NULL,
        StartTime           TIME         NOT NULL,
        EndTime             TIME         NOT NULL,
        RoomNumber          NVARCHAR(20) NOT NULL,
        MaxAppointments     INT          NOT NULL,
        SlotDurationMinutes INT          NOT NULL,
        PRIMARY KEY (DoctorCode, DayOfWeek, StartTime)
    );

    INSERT INTO @SeedSchedules VALUES
    (N'DOC-1001', N'Saturday',  '17:00:00', '20:30:00', N'CHM-201', 20, 15),
    (N'DOC-1001', N'Monday',    '17:00:00', '20:30:00', N'CHM-201', 20, 15),
    (N'DOC-1002', N'Sunday',    '16:30:00', '20:00:00', N'CHM-101', 20, 15),
    (N'DOC-1002', N'Tuesday',   '16:30:00', '20:00:00', N'CHM-101', 20, 15),
    (N'DOC-1003', N'Saturday',  '18:00:00', '21:00:00', N'CHM-101', 25, 15),
    (N'DOC-1003', N'Wednesday', '18:00:00', '21:00:00', N'CHM-101', 25, 15),
    (N'DOC-1004', N'Sunday',    '17:00:00', '20:00:00', N'CHM-201', 20, 15),
    (N'DOC-1005', N'Monday',    '10:00:00', '13:30:00', N'CHM-101', 20, 15),
    (N'DOC-1005', N'Thursday',  '10:00:00', '13:30:00', N'CHM-101', 20, 15),
    (N'DOC-1006', N'Tuesday',   '17:30:00', '21:00:00', N'CHM-201', 20, 15),
    (N'DOC-1007', N'Wednesday', '10:30:00', '13:30:00', N'CHM-201', 20, 15),
    (N'DOC-1008', N'Thursday',  '17:00:00', '20:30:00', N'CHM-201', 20, 15),
    (N'DOC-1009', N'Saturday',  '10:30:00', '13:30:00', N'CHM-101', 18, 15),
    (N'DOC-1010', N'Sunday',    '18:00:00', '21:00:00', N'CHM-201', 16, 20);

    INSERT INTO dbo.DoctorSchedules (
        DoctorId, DayOfWeek, StartTime, EndTime, RoomId,
        MaxAppointments, SlotDurationMinutes, IsActive, EffectiveFrom, EffectiveTo
    )
    SELECT
        d.DoctorId, ss.DayOfWeek, ss.StartTime, ss.EndTime, r.RoomId,
        ss.MaxAppointments, ss.SlotDurationMinutes, 1, '2026-01-01', '2027-12-31'
    FROM @SeedSchedules ss
    INNER JOIN dbo.Doctors d ON d.DoctorCode = ss.DoctorCode
    INNER JOIN dbo.Rooms r ON r.RoomNumber = ss.RoomNumber
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.DoctorSchedules ds
        WHERE ds.DoctorId = d.DoctorId
          AND ds.DayOfWeek = ss.DayOfWeek
          AND ds.StartTime = ss.StartTime
    );

    /* -------------------------------------------------------------------------
       7. SEED 15 HOSPITAL BEDS ACROSS WARDS, CABINS, HDU & ICU
          - 8 Occupied, 5 Available, 1 Reserved, 1 Maintenance
       ------------------------------------------------------------------------- */
    DECLARE @SeedBeds TABLE (
        RoomNumber        NVARCHAR(20)  NOT NULL,
        BedNumber         NVARCHAR(10)  NOT NULL,
        BedType           NVARCHAR(30)  NOT NULL,
        DailyChargeAmount DECIMAL(10,2) NOT NULL,
        Status            NVARCHAR(20)  NOT NULL,
        PRIMARY KEY (RoomNumber, BedNumber)
    );

    INSERT INTO @SeedBeds VALUES
    (N'W-101',   N'B-101A', N'Standard Ward Bed',       1200.00, N'Occupied'),
    (N'W-101',   N'B-101B', N'Standard Ward Bed',       1200.00, N'Occupied'),
    (N'W-101',   N'B-101C', N'Standard Ward Bed',       1200.00, N'Available'),
    (N'W-202',   N'B-202A', N'Orthopedic Traction Bed', 1500.00, N'Occupied'),
    (N'W-202',   N'B-202B', N'Orthopedic Traction Bed', 1500.00, N'Available'),
    (N'W-301',   N'B-301A', N'Pediatric Cot Bed',       1500.00, N'Occupied'),
    (N'W-301',   N'B-301B', N'Pediatric Cot Bed',       1500.00, N'Available'),
    (N'CAB-201', N'CAB-201',N'Single AC Cabin Bed',     4500.00, N'Occupied'),
    (N'CAB-301', N'CAB-301',N'Maternity Cabin Bed',     4000.00, N'Occupied'),
    (N'CAB-501', N'CAB-501',N'Deluxe Cabin Bed',        4200.00, N'Available'),
    (N'HDU-502', N'HDU-502A',N'Renal HDU Monitor Bed',  6500.00, N'Occupied'),
    (N'HDU-502', N'HDU-502B',N'Renal HDU Monitor Bed',  6500.00, N'Reserved'),
    (N'ICU-205', N'ICU-205A',N'Cardiac ICU Bed',        9500.00, N'Occupied'),
    (N'ICU-205', N'ICU-205B',N'Cardiac ICU Bed',        9500.00, N'Available'),
    (N'ICU-401', N'ICU-401A',N'Neuro Ventilator Bed',  10000.00, N'Maintenance');

    INSERT INTO dbo.Beds (RoomId, BedNumber, BedType, DailyChargeAmount, Status)
    SELECT r.RoomId, sb.BedNumber, sb.BedType, sb.DailyChargeAmount, sb.Status
    FROM @SeedBeds sb
    INNER JOIN dbo.Rooms r ON r.RoomNumber = sb.RoomNumber
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Beds b WHERE b.RoomId = r.RoomId AND b.BedNumber = sb.BedNumber
    );

    /* -------------------------------------------------------------------------
       8. SEED 15 FICTIONAL BANGLADESHI PATIENTS (ALL 8 DIVISIONS REPRESENTED)
          - BloodGroup uses exact EF Core ValueConverter codes: A+, A-, B+, B-, AB+, AB-, O+, O-
          - Fictional placeholder NIDs (9990000001001..9990000001015) and non-real
            placeholder phones (01800000201..01800000215) & .invalid emails.
       ------------------------------------------------------------------------- */
    DECLARE @SeedPatients TABLE (
        PatientCode              NVARCHAR(20)  PRIMARY KEY,
        FirstName                NVARCHAR(100) NOT NULL,
        LastName                 NVARCHAR(100) NOT NULL,
        FirstNameBangla          NVARCHAR(100) NOT NULL,
        LastNameBangla           NVARCHAR(100) NOT NULL,
        DateOfBirth              DATETIME2     NOT NULL,
        Gender                   NVARCHAR(10)  NOT NULL,
        BloodGroup               NVARCHAR(5)   NOT NULL,
        NIDNumber                NVARCHAR(17)  NULL,
        BirthCertificateNumber   NVARCHAR(20)  NULL,
        Religion                 NVARCHAR(20)  NOT NULL,
        MaritalStatus            NVARCHAR(20)  NOT NULL,
        Occupation               NVARCHAR(100) NOT NULL,
        PhoneNumber              NVARCHAR(15)  NOT NULL,
        AlternatePhoneNumber     NVARCHAR(15)  NULL,
        Email                    NVARCHAR(100) NULL,
        PresentDivision          NVARCHAR(30)  NOT NULL,
        PresentDistrict          NVARCHAR(30)  NOT NULL,
        PresentUpazila           NVARCHAR(30)  NOT NULL,
        PresentAddressLine       NVARCHAR(200) NOT NULL,
        PermanentDivision        NVARCHAR(30)  NOT NULL,
        PermanentDistrict        NVARCHAR(30)  NOT NULL,
        PermanentUpazila         NVARCHAR(30)  NOT NULL,
        PermanentAddressLine     NVARCHAR(200) NOT NULL,
        GuardianName             NVARCHAR(100) NOT NULL,
        GuardianRelation         NVARCHAR(30)  NOT NULL,
        GuardianPhone            NVARCHAR(15)  NOT NULL,
        EmergencyContactName     NVARCHAR(100) NOT NULL,
        EmergencyContactRelation NVARCHAR(30)  NOT NULL,
        EmergencyContactPhone    NVARCHAR(15)  NOT NULL,
        Allergies                NVARCHAR(500) NOT NULL,
        ChronicConditions        NVARCHAR(500) NOT NULL,
        DaysAgoRegistered        INT           NOT NULL
    );

    INSERT INTO @SeedPatients VALUES
    (N'PAT-2001', N'Tanvir', N'Ahmed', N'তানভীর', N'আহমেদ', '1986-05-14', N'Male', N'B+', N'9990000001001', NULL,
     N'Islam', N'Married', N'Software Engineer', N'01800000201', N'01800000301', N'tanvir.pat2001@demo-hms.invalid',
     N'Dhaka', N'Dhaka', N'Dhanmondi', N'House 32, Road 7/A, Dhanmondi, Dhaka-1209',
     N'Dhaka', N'Munshiganj', N'Sreenagar', N'Vill: Bhagyakul, Sreenagar, Munshiganj',
     N'Rafiqul Islam', N'Father', N'01800000301', N'Nusrat Jahan', N'Spouse', N'01800000301',
     N'House dust mite', N'Essential Hypertension, Dyslipidemia', 30),

    (N'PAT-2002', N'Nusrat', N'Jahan', N'নুসরাত', N'জাহান', '1995-11-20', N'Female', N'O+', N'9990000001002', NULL,
     N'Islam', N'Married', N'School Teacher', N'01800000202', NULL, N'nusrat.pat2002@demo-hms.invalid',
     N'Dhaka', N'Dhaka', N'Mirpur', N'Block C, Section 10, Mirpur, Dhaka-1216',
     N'Barishal', N'Barishal', N'Barishal Sadar', N'Bogra Road, Barishal Sadar',
     N'Kamrul Hasan', N'Spouse', N'01800000302', N'Kamrul Hasan', N'Spouse', N'01800000302',
     N'No known drug allergy', N'Second Trimester Pregnancy (G2P1)', 27),

    (N'PAT-2003', N'Mahmudul', N'Hasan', N'মাহমুদুল', N'হাসান', '1974-02-10', N'Male', N'A+', N'9990000001003', NULL,
     N'Islam', N'Married', N'Garments Merchandiser', N'01800000203', NULL, N'mahmud.pat2003@demo-hms.invalid',
     N'Chattogram', N'Chattogram', N'Panchlaish', N'Flat 4B, Nasirabad Housing Society, Chattogram',
     N'Chattogram', N'Cumilla', N'Laksam', N'Laksam Bazar Road, Cumilla',
     N'Rehana Begum', N'Spouse', N'01800000303', N'Rehana Begum', N'Spouse', N'01800000303',
     N'Penicillin', N'Type 2 Diabetes Mellitus, Fever under evaluation', 24),

    (N'PAT-2004', N'Farzana', N'Yeasmin', N'ফারজানা', N'ইয়াসমিন', '1999-08-05', N'Female', N'AB+', N'9990000001004', NULL,
     N'Islam', N'Single', N'University Student', N'01800000204', NULL, N'farzana.pat2004@demo-hms.invalid',
     N'Dhaka', N'Dhaka', N'Uttara', N'Sector 7, Road 18, House 14, Uttara, Dhaka-1230',
     N'Rajshahi', N'Bogura', N'Sherpur', N'College Road, Sherpur, Bogura',
     N'Anwar Hossain', N'Father', N'01800000304', N'Anwar Hossain', N'Father', N'01800000304',
     N'Prawn / Shellfish', N'Chronic Migraine without Aura', 21),

    (N'PAT-2005', N'Subrata', N'Chakraborty', N'সুব্রত', N'চক্রবর্তী', '1966-12-18', N'Male', N'O-', N'9990000001005', NULL,
     N'Hinduism', N'Married', N'Retired Bank Officer', N'01800000205', NULL, N'subrata.pat2005@demo-hms.invalid',
     N'Sylhet', N'Sylhet', N'Sylhet Sadar', N'House 19, Zindabazar Taltola Road, Sylhet',
     N'Sylhet', N'Moulvibazar', N'Sreemangal', N'Guha Road, Sreemangal',
     N'Arpita Chakraborty', N'Spouse', N'01800000305', N'Sourav Chakraborty', N'Son', N'01800000305',
     N'Sulfonamides', N'Ischemic Heart Disease, Stable Angina', 19),

    (N'PAT-2006', N'Ayesha', N'Siddiqua', N'আয়েশা', N'সিদ্দিকা', '1983-04-25', N'Female', N'B+', N'9990000001006', NULL,
     N'Islam', N'Married', N'Homemaker', N'01800000206', NULL, N'ayesha.pat2006@demo-hms.invalid',
     N'Rajshahi', N'Rajshahi', N'Boalia', N'Shaheb Bazar Zero Point, Boalia, Rajshahi',
     N'Rajshahi', N'Natore', N'Singra', N'Singra Pourashava, Natore',
     N'Tariqul Islam', N'Spouse', N'01800000306', N'Tariqul Islam', N'Spouse', N'01800000306',
     N'None', N'Non-Alcoholic Steatohepatitis (Fatty Liver)', 17),

    (N'PAT-2007', N'Mehedi', N'Hasan', N'মেহেদী', N'হাসান', '1997-10-12', N'Male', N'O+', N'9990000001007', NULL,
     N'Islam', N'Married', N'Civil Engineer', N'01800000207', NULL, N'mehedi.pat2007@demo-hms.invalid',
     N'Khulna', N'Khulna', N'Sonadanga', N'Sonadanga R/A Phase 2, Khulna',
     N'Khulna', N'Jashore', N'Abhaynagar', N'Noapara Bazar, Jashore',
     N'Jalal Uddin', N'Father', N'01800000307', N'Sumaiya Akter', N'Spouse', N'01800000307',
     N'None', N'Right Knee Osteoarthritis & Meniscal Injury', 15),

    (N'PAT-2008', N'Taslima', N'Begum', N'তসলিমা', N'বেগম', '1960-01-30', N'Female', N'A+', N'9990000001008', NULL,
     N'Islam', N'Widowed', N'Retired Teacher', N'01800000208', NULL, NULL,
     N'Rangpur', N'Rangpur', N'Rangpur Sadar', N'Dhap Jail Road, Rangpur Sadar',
     N'Rangpur', N'Kurigram', N'Ulipur', N'Ulipur Bazar, Kurigram',
     N'Mizanur Rahman', N'Son', N'01800000308', N'Mizanur Rahman', N'Son', N'01800000308',
     N'NSAIDs (Ibuprofen)', N'Chronic Kidney Disease Stage 3, Hypertension', 13),

    (N'PAT-2009', N'Arafat', N'Islam', N'আরাফাত', N'ইসলাম', '2021-07-09', N'Male', N'B+', NULL, N'20212690009991009',
     N'Islam', N'Single', N'Child (Infant/Preschool)', N'01800000209', NULL, NULL,
     N'Mymensingh', N'Mymensingh', N'Mymensingh Sadar', N'Charpara Medical Road, Mymensingh',
     N'Mymensingh', N'Netrokona', N'Kendua', N'Kendua Sadar, Netrokona',
     N'Shafiqul Islam', N'Father', N'01800000309', N'Shafiqul Islam', N'Father', N'01800000309',
     N'Cold air & dust', N'Recurrent Wheezing & Bronchiolitis', 11),

    (N'PAT-2010', N'Sharmin', N'Sultana', N'শারমিন', N'সুলতানা', '1991-03-17', N'Female', N'O+', N'9990000001010', NULL,
     N'Islam', N'Married', N'Bank Officer', N'01800000210', NULL, N'sharmin.pat2010@demo-hms.invalid',
     N'Dhaka', N'Dhaka', N'Badda', N'Middle Badda Link Road, Dhaka-1212',
     N'Barishal', N'Bhola', N'Char Fasson', N'Char Fasson Sadar, Bhola',
     N'Zahidul Islam', N'Spouse', N'01800000310', N'Zahidul Islam', N'Spouse', N'01800000310',
     N'None', N'Chronic Suppurative Otitis Media (CSOM)', 9),

    (N'PAT-2011', N'Abdur', N'Rahim', N'আব্দুর', N'রহিম', '1958-09-01', N'Male', N'A-', N'9990000001011', NULL,
     N'Islam', N'Married', N'Textile Trader', N'01800000211', NULL, N'rahim.pat2011@demo-hms.invalid',
     N'Dhaka', N'Narayanganj', N'Fatullah', N'Chashara Balur Math, Narayanganj',
     N'Dhaka', N'Narayanganj', N'Sonargaon', N'Mograpara, Sonargaon',
     N'Imran Hossain', N'Son', N'01800000311', N'Imran Hossain', N'Son', N'01800000311',
     N'None', N'Lumbar Disc Prolapse (PLID L4-L5) with Radiculopathy', 7),

    (N'PAT-2012', N'Sadia', N'Afrin', N'সাদিয়া', N'আফরিন', '2001-06-22', N'Female', N'B-', N'9990000001012', NULL,
     N'Islam', N'Single', N'UX Designer', N'01800000212', NULL, N'sadia.pat2012@demo-hms.invalid',
     N'Dhaka', N'Dhaka', N'Mohammadpur', N'Tajmahal Road, Block C, Mohammadpur, Dhaka-1207',
     N'Khulna', N'Kushtia', N'Kumarkhali', N'Kumarkhali Bazar, Kushtia',
     N'Humayun Kabir', N'Father', N'01800000312', N'Humayun Kabir', N'Father', N'01800000312',
     N'None', N'Acute Dengue Fever Follow-up', 6),

    (N'PAT-2013', N'Nazmul', N'Huda', N'নাজমুল', N'হুদা', '1980-11-11', N'Male', N'AB-', N'9990000001013', NULL,
     N'Islam', N'Married', N'College Lecturer', N'01800000213', NULL, N'nazmul.pat2013@demo-hms.invalid',
     N'Chattogram', N'Feni', N'Feni Sadar', N'Trunk Road, Feni Sadar',
     N'Chattogram', N'Feni', N'Parshuram', N'Parshuram Pourashava, Feni',
     N'Salma Akter', N'Spouse', N'01800000313', N'Salma Akter', N'Spouse', N'01800000313',
     N'Pollen', N'Allergic Rhinosinusitis & Deviated Nasal Septum', 4),

    (N'PAT-2014', N'Morshed', N'Alam', N'মোরশেদ', N'আলম', '1971-04-03', N'Male', N'O+', N'9990000001014', NULL,
     N'Islam', N'Married', N'Industrial Supervisor', N'01800000214', NULL, N'morshed.pat2014@demo-hms.invalid',
     N'Dhaka', N'Gazipur', N'Tongi', N'Station Road, Tongi, Gazipur',
     N'Mymensingh', N'Jamalpur', N'Islampur', N'Islampur Bazar, Jamalpur',
     N'Razia Sultana', N'Spouse', N'01800000314', N'Razia Sultana', N'Spouse', N'01800000314',
     N'Aspirin', N'Peptic Ulcer Disease & Mild Gastritis', 2),

    (N'PAT-2015', N'Tahmina', N'Akter', N'তাহমিনা', N'আক্তার', '1993-12-29', N'Female', N'A+', N'9990000001015', NULL,
     N'Islam', N'Married', N'Chartered Accountant', N'01800000215', NULL, N'tahmina.pat2015@demo-hms.invalid',
     N'Dhaka', N'Dhaka', N'Vatara', N'Block D, Road 5, Bashundhara R/A, Dhaka-1229',
     N'Sylhet', N'Habiganj', N'Madhabpur', N'Madhabpur Pourashava, Habiganj',
     N'Saiful Islam', N'Spouse', N'01800000315', N'Saiful Islam', N'Spouse', N'01800000315',
     N'None', N'Third Trimester High-Risk Antenatal Care', 1);

    INSERT INTO dbo.Patients (
        UserId, PatientCode, FirstName, LastName, FirstNameBangla, LastNameBangla,
        DateOfBirth, Gender, BloodGroup, NIDNumber, BirthCertificateNumber,
        Religion, MaritalStatus, Occupation, PhoneNumber, AlternatePhoneNumber, Email,
        PresentDivision, PresentDistrict, PresentUpazila, PresentAddressLine,
        PermanentDivision, PermanentDistrict, PermanentUpazila, PermanentAddressLine,
        GuardianName, GuardianRelation, GuardianPhone,
        EmergencyContactName, EmergencyContactRelation, EmergencyContactPhone,
        Allergies, ChronicConditions, IsActive, IsDeleted, DeletedAt, RegisteredAt
    )
    SELECT
        NULL, sp.PatientCode, sp.FirstName, sp.LastName, sp.FirstNameBangla, sp.LastNameBangla,
        sp.DateOfBirth, sp.Gender, sp.BloodGroup, sp.NIDNumber, sp.BirthCertificateNumber,
        sp.Religion, sp.MaritalStatus, sp.Occupation, sp.PhoneNumber, sp.AlternatePhoneNumber, sp.Email,
        sp.PresentDivision, sp.PresentDistrict, sp.PresentUpazila, sp.PresentAddressLine,
        sp.PermanentDivision, sp.PermanentDistrict, sp.PermanentUpazila, sp.PermanentAddressLine,
        sp.GuardianName, sp.GuardianRelation, sp.GuardianPhone,
        sp.EmergencyContactName, sp.EmergencyContactRelation, sp.EmergencyContactPhone,
        sp.Allergies, sp.ChronicConditions, 1, 0, NULL, DATEADD(DAY, -sp.DaysAgoRegistered, @NowUtc)
    FROM @SeedPatients sp
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Patients p
        WHERE p.PatientCode = sp.PatientCode
           OR (sp.NIDNumber IS NOT NULL AND p.NIDNumber = sp.NIDNumber)
    );

    /* -------------------------------------------------------------------------
       9. SEED 10 INPATIENT BED ALLOCATIONS
          - 8 Active allocations on the 8 Occupied beds (strictly 1-to-1 per occupied bed)
          - 2 Discharged historical allocations on currently Available beds
       ------------------------------------------------------------------------- */
    DECLARE @SeedAllocations TABLE (
        RoomNumber          NVARCHAR(20)  NOT NULL,
        BedNumber           NVARCHAR(10)  NOT NULL,
        PatientCode         NVARCHAR(20)  NOT NULL,
        DoctorCode          NVARCHAR(20)  NOT NULL,
        DaysAgoAdmitted     INT           NOT NULL,
        ExpectedStayDays    INT           NOT NULL,
        ActualDischargeDays INT           NULL,
        AdmissionReason     NVARCHAR(500) NOT NULL,
        DischargeNotes      NVARCHAR(500) NULL,
        Status              NVARCHAR(20)  NOT NULL,
        PRIMARY KEY (RoomNumber, BedNumber, PatientCode)
    );

    INSERT INTO @SeedAllocations VALUES
    (N'W-101',   N'B-101A',   N'PAT-2012', N'DOC-1003', 3, 5, NULL, N'Acute Dengue Fever with warning signs & platelet monitoring', NULL, N'Active'),
    (N'W-101',   N'B-101B',   N'PAT-2003', N'DOC-1003', 2, 4, NULL, N'Uncontrolled Type-2 Diabetes with acute febrile illness',      NULL, N'Active'),
    (N'W-202',   N'B-202A',   N'PAT-2007', N'DOC-1008', 4, 6, NULL, N'Arthroscopic meniscal repair & post-operative rehabilitation', NULL, N'Active'),
    (N'W-301',   N'B-301A',   N'PAT-2009', N'DOC-1007', 2, 4, NULL, N'Acute bronchiolitis requiring oxygen & nebulization therapy',   NULL, N'Active'),
    (N'CAB-201', N'CAB-201',  N'PAT-2001', N'DOC-1001', 3, 5, NULL, N'Hypertensive urgency & coronary ischemia evaluation',          NULL, N'Active'),
    (N'CAB-301', N'CAB-301',  N'PAT-2015', N'DOC-1005', 2, 5, NULL, N'Third-trimester gestational hypertension observation',         NULL, N'Active'),
    (N'HDU-502', N'HDU-502A', N'PAT-2008', N'DOC-1009', 4, 7, NULL, N'CKD Stage 3b with fluid overload & electrolyte correction',    NULL, N'Active'),
    (N'ICU-205', N'ICU-205A', N'PAT-2005', N'DOC-1001', 5, 7, NULL, N'Non-ST elevation myocardial infarction (NSTEMI) CCU care',     NULL, N'Active'),
    (N'W-101',   N'B-101C',   N'PAT-2014', N'DOC-1003', 9, 3, 6,    N'Acute erosive gastritis with dehydration',                     N'Discharged stable on oral PPI therapy.', N'Discharged'),
    (N'CAB-501', N'CAB-501',  N'PAT-2006', N'DOC-1006', 8, 3, 5,    N'Diagnostic fibroscan & hepatic transaminitis observation',     N'Discharged with hepatoprotective & diet plan.', N'Discharged');

    INSERT INTO dbo.BedAllocations (
        BedId, PatientId, AdmittedByDoctorId, AdmissionDate,
        ExpectedDischargeDate, ActualDischargeDate, AdmissionReason, DischargeNotes, Status
    )
    SELECT
        b.BedId, p.PatientId, d.DoctorId,
        DATEADD(DAY, -sa.DaysAgoAdmitted, @NowUtc),
        DATEADD(DAY, -sa.DaysAgoAdmitted + sa.ExpectedStayDays, @NowUtc),
        CASE WHEN sa.ActualDischargeDays IS NOT NULL THEN DATEADD(DAY, -sa.ActualDischargeDays, @NowUtc) ELSE NULL END,
        sa.AdmissionReason, sa.DischargeNotes, sa.Status
    FROM @SeedAllocations sa
    INNER JOIN dbo.Rooms r ON r.RoomNumber = sa.RoomNumber
    INNER JOIN dbo.Beds b ON b.RoomId = r.RoomId AND b.BedNumber = sa.BedNumber
    INNER JOIN dbo.Patients p ON p.PatientCode = sa.PatientCode
    INNER JOIN dbo.Doctors d ON d.DoctorCode = sa.DoctorCode
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.BedAllocations ba
        WHERE ba.BedId = b.BedId AND ba.PatientId = p.PatientId
    );

    /* -------------------------------------------------------------------------
       10. SEED 15 OPD APPOINTMENTS & 13 APPOINTMENT TOKENS
           - DepartmentId always matches the assigned Doctor's DepartmentId.
           - Includes Completed, InProgress, CheckedIn, Confirmed, Pending,
             Cancelled (with CancelledReason), and NoShow statuses.
           - Includes appointments on @Today so sp_GetTodaysAppointments returns rows.
       ------------------------------------------------------------------------- */
    DECLARE @SeedAppointments TABLE (
        AppointmentCode NVARCHAR(20)  PRIMARY KEY,
        PatientCode     NVARCHAR(20)  NOT NULL,
        DoctorCode      NVARCHAR(20)  NOT NULL,
        ScheduleDay     NVARCHAR(15)  NOT NULL,
        DayOffset       INT           NOT NULL,
        AppointmentTime TIME          NOT NULL,
        Status          NVARCHAR(20)  NOT NULL,
        AppointmentType NVARCHAR(20)  NOT NULL,
        ReasonForVisit  NVARCHAR(500) NOT NULL,
        IsPaid          BIT           NOT NULL,
        CancelledReason NVARCHAR(500) NULL,
        Notes           NVARCHAR(500) NOT NULL,
        IssueToken      BIT           NOT NULL,
        TokenStatus     NVARCHAR(20)  NULL
    );

    INSERT INTO @SeedAppointments VALUES
    (N'APT-3001', N'PAT-2001', N'DOC-1001', N'Saturday',  -5, '17:00:00', N'Completed',  N'New',      N'Exertional chest tightness and blood pressure review',          1, NULL, N'ECG and lipid profile advised.', 1, N'Served'),
    (N'APT-3002', N'PAT-2004', N'DOC-1002', N'Sunday',    -4, '16:30:00', N'Completed',  N'New',      N'Recurrent throbbing unilateral migraine headache with photophobia', 1, NULL, N'Migraine prophylaxis initiated.', 1, N'Served'),
    (N'APT-3003', N'PAT-2003', N'DOC-1003', N'Saturday',  -4, '18:00:00', N'Completed',  N'New',      N'High grade fever for 4 days with retro-orbital pain and myalgia',   1, NULL, N'CBC and Dengue NS1 ordered.', 1, N'Served'),
    (N'APT-3004', N'PAT-2010', N'DOC-1004', N'Sunday',    -3, '17:00:00', N'Completed',  N'New',      N'Right ear discharge, tinnitus and conductive hearing loss',         1, NULL, N'Otoscopy and topical antibiotic drops prescribed.', 1, N'Served'),
    (N'APT-3005', N'PAT-2002', N'DOC-1005', N'Monday',    -3, '10:00:00', N'Completed',  N'FollowUp', N'Second trimester antenatal checkup and anomaly scan review',        1, NULL, N'Fetal heart rate normal; calcium & iron continued.', 1, N'Served'),
    (N'APT-3006', N'PAT-2006', N'DOC-1006', N'Tuesday',   -2, '17:30:00', N'Completed',  N'New',      N'Right upper quadrant discomfort, elevated SGPT and fatty liver',    1, NULL, N'LFT and hepatobiliary USG reviewed.', 1, N'Served'),
    (N'APT-3007', N'PAT-2009', N'DOC-1007', N'Wednesday', -2, '10:30:00', N'Completed',  N'New',      N'Childhood nocturnal cough, wheezing and nebulization review',       1, NULL, N'Inhaler spacer technique demonstrated to parents.', 1, N'Served'),
    (N'APT-3008', N'PAT-2007', N'DOC-1008', N'Thursday',  -1, '17:00:00', N'Completed',  N'New',      N'Right knee pain and locking after sports injury',                   1, NULL, N'Knee orthopedic examination completed.', 1, N'Served'),
    (N'APT-3009', N'PAT-2008', N'DOC-1009', N'Saturday',  -1, '10:30:00', N'Completed',  N'FollowUp', N'CKD Stage 3 serum creatinine, eGFR and blood pressure review',      1, NULL, N'Renal dose adjustment completed.', 1, N'Served'),
    (N'APT-3010', N'PAT-2011', N'DOC-1010', N'Sunday',     0, '18:00:00', N'Completed',  N'New',      N'Low back pain radiating to left leg (PLID L4-L5 assessment)',      1, NULL, N'Neurological exam and spine care advice given.', 1, N'Served'),
    (N'APT-3011', N'PAT-2012', N'DOC-1003', N'Wednesday',  0, '18:15:00', N'InProgress', N'FollowUp', N'Dengue recovery platelet count and hydration review',               1, NULL, N'Currently in consultation chamber.', 1, N'Called'),
    (N'APT-3012', N'PAT-2005', N'DOC-1001', N'Monday',     0, '17:30:00', N'CheckedIn',  N'FollowUp', N'Post-angina medication titration and troponin review',              1, NULL, N'Waiting outside Room CHM-201.', 1, N'Waiting'),
    (N'APT-3013', N'PAT-2015', N'DOC-1005', N'Thursday',   0, '10:30:00', N'Confirmed',  N'FollowUp', N'Third trimester fetal biometric ultrasound & BP monitoring',        1, NULL, N'Confirmed for today morning OPD.', 1, N'Waiting'),
    (N'APT-3014', N'PAT-2013', N'DOC-1004', N'Sunday',     1, '17:30:00', N'Pending',    N'New',      N'Allergic rhinitis, nasal blockage and deviated septum evaluation',  0, NULL, N'Online booking awaiting front-desk confirmation.', 0, NULL),
    (N'APT-3015', N'PAT-2014', N'DOC-1006', N'Tuesday',   -1, '18:00:00', N'Cancelled',  N'New',      N'Epigastric burning and acid reflux consultation',                   0, N'Patient requested rescheduling due to out-of-district travel from Gazipur.', N'Cancelled by patient over phone.', 0, NULL);

    INSERT INTO dbo.Appointments (
        AppointmentCode, PatientId, DoctorId, DepartmentId, ScheduleId,
        AppointmentDate, AppointmentTime, Status, AppointmentType,
        ReasonForVisit, ConsultationFee, IsPaid, BookedAt, BookedByUserId,
        CancelledReason, Notes
    )
    SELECT
        sa.AppointmentCode,
        p.PatientId,
        d.DoctorId,
        d.DepartmentId,
        (SELECT TOP 1 ds.ScheduleId FROM dbo.DoctorSchedules ds WHERE ds.DoctorId = d.DoctorId AND ds.DayOfWeek = sa.ScheduleDay ORDER BY ds.ScheduleId),
        DATEADD(DAY, sa.DayOffset, @Today),
        sa.AppointmentTime,
        sa.Status,
        CASE WHEN sa.AppointmentType = N'FollowUp' THEN N'FollowUp' ELSE N'New' END,
        sa.ReasonForVisit,
        CASE WHEN sa.AppointmentType = N'FollowUp' AND d.FollowUpFee IS NOT NULL THEN d.FollowUpFee ELSE d.ConsultationFee END,
        sa.IsPaid,
        DATEADD(DAY, sa.DayOffset - 1, @NowUtc),
        @ReceptionUserId,
        sa.CancelledReason,
        sa.Notes
    FROM @SeedAppointments sa
    INNER JOIN dbo.Patients p ON p.PatientCode = sa.PatientCode
    INNER JOIN dbo.Doctors d ON d.DoctorCode = sa.DoctorCode
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Appointments a WHERE a.AppointmentCode = sa.AppointmentCode
    );

    -- Seed 13 AppointmentTokens (1-to-1 with appointments where IssueToken = 1)
    ;WITH TokenCandidates AS (
        SELECT
            a.AppointmentId,
            a.DoctorId,
            a.AppointmentDate AS TokenDate,
            ROW_NUMBER() OVER (PARTITION BY a.DoctorId, a.AppointmentDate ORDER BY a.AppointmentTime, a.AppointmentId) AS TokenNumber,
            sa.TokenStatus,
            a.BookedAt AS IssuedAt,
            CASE WHEN sa.TokenStatus IN (N'Called', N'Served') THEN DATEADD(HOUR, 2, a.BookedAt) ELSE NULL END AS CalledAt
        FROM @SeedAppointments sa
        INNER JOIN dbo.Appointments a ON a.AppointmentCode = sa.AppointmentCode
        WHERE sa.IssueToken = 1
    )
    INSERT INTO dbo.AppointmentTokens (
        AppointmentId, DoctorId, TokenDate, TokenNumber, Status, IssuedAt, CalledAt
    )
    SELECT
        tc.AppointmentId, tc.DoctorId, tc.TokenDate, tc.TokenNumber, tc.TokenStatus, tc.IssuedAt, tc.CalledAt
    FROM TokenCandidates tc
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.AppointmentTokens t WHERE t.AppointmentId = tc.AppointmentId
    );

    /* -------------------------------------------------------------------------
       11. SEED 12 MEDICAL RECORDS & 14 DIAGNOSES
           - SpO2 column in SQL is DECIMAL(4,1) NULL while C# MedicalRecord.SpO2 is int?.
             To prevent SqlDataReader.GetInt32 InvalidCastException on EF Core queries,
             SpO2 is kept NULL in the column and recorded inside ClinicalNotes.
       ------------------------------------------------------------------------- */
    DECLARE @SeedRecords TABLE (
        AppointmentCode         NVARCHAR(20)  PRIMARY KEY,
        PatientCode             NVARCHAR(20)  NOT NULL,
        DoctorCode              NVARCHAR(20)  NOT NULL,
        ChiefComplaint          NVARCHAR(500) NOT NULL,
        HistoryOfPresentIllness NVARCHAR(MAX) NOT NULL,
        HeightCm                DECIMAL(5,2)  NOT NULL,
        WeightKg                DECIMAL(5,2)  NOT NULL,
        BloodPressure           NVARCHAR(20)  NOT NULL,
        TemperatureCelsius      DECIMAL(4,1)  NOT NULL,
        PulseRate               INT           NOT NULL,
        RespiratoryRate         INT           NOT NULL,
        ClinicalNotes           NVARCHAR(MAX) NOT NULL,
        FollowUpDays            INT           NOT NULL
    );

    INSERT INTO @SeedRecords VALUES
    (N'APT-3001', N'PAT-2001', N'DOC-1001',
     N'Chest tightness on climbing stairs and elevated home BP readings for 2 weeks',
     N'39-year-old software engineer from Dhanmondi with known hypertension and dyslipidemia presenting with exertional retrosternal heaviness relieved by rest.',
     170.00, 76.50, N'150/95', 36.8, 84, 18,
     N'SpO2: 98% on room air. Heart sounds S1+S2 normal, no murmur. 12-lead ECG shows sinus rhythm with mild LV strain. Advised Fasting Lipid Profile, hs-Troponin-I, and dual antihypertensive therapy.', 14),

    (N'APT-3002', N'PAT-2004', N'DOC-1002',
     N'Recurrent right-sided throbbing headache with nausea and photophobia',
     N'27-year-old university student reporting 3-4 episodes per month of pulsatile headache lasting 12-24 hours triggered by sleep deprivation and screen exposure.',
     158.00, 54.00, N'115/75', 36.6, 76, 16,
     N'SpO2: 99% on room air. Cranial nerves II-XII intact, fundus normal, no focal neurological deficit. Clinical picture consistent with migraine without aura.', 30),

    (N'APT-3003', N'PAT-2003', N'DOC-1003',
     N'High grade fever (103 F) for 4 days with severe body ache and retro-orbital pain',
     N'52-year-old diabetic patient presenting during monsoon dengue season with acute febrile illness, anorexia, and mild palmar erythema.',
     168.00, 74.00, N'125/80', 39.1, 98, 20,
     N'SpO2: 97% on room air. Tourniquet test mildly positive. Lungs clear. Advised urgent CBC with platelet count, Dengue NS1 antigen, FBS, and oral rehydration; avoid NSAIDs.', 3),

    (N'APT-3004', N'PAT-2010', N'DOC-1004',
     N'Intermittent mucopurulent discharge from right ear and reduced hearing for 3 months',
     N'35-year-old banker with history of recurrent upper respiratory tract infections and right ear discharge without vertigo or facial weakness.',
     160.00, 61.00, N'120/78', 36.7, 74, 16,
     N'SpO2: 99% on room air. Otoscopy reveals central perforation of right tympanic membrane (tubotympanic CSOM). Aural toileting done; topical antibiotic ear drops and systemic antihistamine advised.', 14),

    (N'APT-3005', N'PAT-2002', N'DOC-1005',
     N'Routine 24-week antenatal checkup and fetal movement review',
     N'30-year-old G2P1 mother at 24 weeks gestation reporting good fetal movements, no per-vaginal bleeding or pedal edema.',
     156.00, 63.50, N'118/76', 36.7, 82, 18,
     N'SpO2: 99% on room air. Symphysio-fundal height corresponds to 24 weeks; fetal heart rate 144 bpm regular. Continue oral calcium-vitamin D3 and hematinic supplementation.', 28),

    (N'APT-3006', N'PAT-2006', N'DOC-1006',
     N'Dull right upper abdominal heaviness and fatigue with elevated SGPT',
     N'43-year-old homemaker from Rajshahi found to have Grade-2 hepatic steatosis on ultrasound and mildly elevated transaminases.',
     155.00, 68.00, N'128/82', 36.7, 78, 17,
     N'SpO2: 98% on room air. Soft non-tender hepatomegaly (1 cm below costal margin), no stigmata of chronic liver disease. Advised SGPT, Bilirubin, Fasting Lipid Profile, weight reduction, and hepatoprotective therapy.', 30),

    (N'APT-3007', N'PAT-2009', N'DOC-1007',
     N'Nocturnal cough, audible wheeze and mild chest indrawing for 3 days',
     N'5-year-old child from Mymensingh with history of childhood bronchial asthma triggered by seasonal weather change.',
     108.00, 18.20, N'96/62', 37.3, 108, 28,
     N'SpO2: 96% on room air. Bilateral expiratory rhonchi on auscultation, no cyanosis. Nebulization given in clinic; prescribed Montelukast and salbutamol MDI with spacer.', 7),

    (N'APT-3008', N'PAT-2007', N'DOC-1008',
     N'Right knee pain, swelling and mechanical locking while walking',
     N'29-year-old civil engineer who sustained a twisting injury to the right knee 3 weeks ago; persistent medial joint line tenderness.',
     173.00, 78.00, N'122/80', 36.6, 72, 16,
     N'SpO2: 99% on room air. McMurray test positive over medial meniscus; Lachman grade 1. Advised short course Etoricoxib, gastroprotection, quadriceps physiotherapy, and arthroscopic evaluation.', 14),

    (N'APT-3009', N'PAT-2008', N'DOC-1009',
     N'Bilateral ankle swelling, fatigue and CKD Stage 3 follow-up',
     N'66-year-old widowed patient from Rangpur with long-standing hypertension and CKD Stage 3b on regular nephrology follow-up.',
     152.00, 58.00, N'146/88', 36.6, 80, 18,
     N'SpO2: 97% on room air. Mild bilateral pitting pedal edema. Ordered repeat Serum Creatinine, Urine R/M/E, and CBC; adjusted antihypertensive and calcium supplementation.', 21),

    (N'APT-3010', N'PAT-2011', N'DOC-1010',
     N'Lower back pain radiating down left lower limb with paresthesia',
     N'68-year-old businessman from Narayanganj with L4-L5 prolapsed intervertebral disc causing left L5 radiculopathy for 6 weeks.',
     166.00, 71.00, N'136/84', 36.7, 76, 17,
     N'SpO2: 98% on room air. Straight leg raising restricted at 45 degrees on left; ankle jerk preserved, no bowel/bladder involvement. Advised conservative neurosurgical management and physiotherapy.', 21),

    (N'APT-3011', N'PAT-2012', N'DOC-1003',
     N'Convalescent dengue fever follow-up with generalized weakness',
     N'25-year-old designer on day 6 of dengue illness; afebrile for 36 hours with improving appetite and confluent recovery rash.',
     161.00, 53.00, N'110/72', 36.7, 78, 17,
     N'SpO2: 98% on room air. Hemodynamically stable, hematocrit stable, platelet count trending upward. Continue oral fluids and paracetamol SOS.', 7),

    (N'APT-3013', N'PAT-2015', N'DOC-1005',
     N'34-week antenatal visit with borderline blood pressure elevation',
     N'32-year-old primigravida from Bashundhara R/A presenting at 34 weeks with BP 138/88 mmHg and trace ankle edema, no headache or visual blurring.',
     159.00, 67.00, N'138/88', 36.7, 86, 18,
     N'SpO2: 99% on room air. Uterus 34 weeks size, cephalic presentation, FHR 140/min. Ordered Urine R/M/E for proteinuria and USG fetal biometry; admitted to maternity cabin for BP monitoring.', 7);

    INSERT INTO dbo.MedicalRecords (
        PatientId, DoctorId, AppointmentId, VisitDate, ChiefComplaint,
        HistoryOfPresentIllness, HeightCm, WeightKg, BloodPressure,
        TemperatureCelsius, PulseRate, RespiratoryRate, SpO2,
        ClinicalNotes, FollowUpDate, CreatedAt
    )
    SELECT
        p.PatientId,
        d.DoctorId,
        a.AppointmentId,
        CAST(a.AppointmentDate AS DATETIME2),
        sr.ChiefComplaint,
        sr.HistoryOfPresentIllness,
        sr.HeightCm,
        sr.WeightKg,
        sr.BloodPressure,
        sr.TemperatureCelsius,
        sr.PulseRate,
        sr.RespiratoryRate,
        NULL, -- Kept NULL to avoid EF Core int? vs SQL DECIMAL(4,1) cast exception
        sr.ClinicalNotes,
        DATEADD(DAY, sr.FollowUpDays, CAST(a.AppointmentDate AS DATETIME2)),
        a.BookedAt
    FROM @SeedRecords sr
    INNER JOIN dbo.Appointments a ON a.AppointmentCode = sr.AppointmentCode
    INNER JOIN dbo.Patients p ON p.PatientCode = sr.PatientCode
    INNER JOIN dbo.Doctors d ON d.DoctorCode = sr.DoctorCode
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.MedicalRecords mr WHERE mr.AppointmentId = a.AppointmentId
    );

    -- Seed 14 ICD-10 Diagnoses across the 12 MedicalRecords
    DECLARE @SeedDiagnoses TABLE (
        AppointmentCode NVARCHAR(20)  NOT NULL,
        DiagnosisName   NVARCHAR(200) NOT NULL,
        ICD10Code       NVARCHAR(20)  NOT NULL,
        DiagnosisType   NVARCHAR(30)  NOT NULL,
        Notes           NVARCHAR(500) NOT NULL,
        PRIMARY KEY (AppointmentCode, ICD10Code)
    );

    INSERT INTO @SeedDiagnoses VALUES
    (N'APT-3001', N'Essential (primary) hypertension with angina pectoris', N'I10',   N'Primary',     N'Uncontrolled stage-2 hypertension requiring combination therapy.'),
    (N'APT-3001', N'Pure hypercholesterolemia / mixed dyslipidemia',        N'E78.0', N'Secondary',   N'Elevated LDL cholesterol on fasting lipid profile.'),
    (N'APT-3002', N'Migraine without aura, not intractable',                N'G43.0', N'Confirmed',   N'Typical episodic unilateral pulsatile migraine.'),
    (N'APT-3003', N'Dengue fever [classical dengue] with thrombocytopenia', N'A97.0', N'Confirmed',   N'NS1 antigen positive acute dengue infection.'),
    (N'APT-3003', N'Type 2 diabetes mellitus without complications',        N'E11.9', N'Secondary',   N'Concomitant hyperglycemia during febrile illness.'),
    (N'APT-3004', N'Chronic tubotympanic suppurative otitis media',         N'H66.1', N'Confirmed',   N'Right safe-type CSOM with central perforation.'),
    (N'APT-3005', N'Supervision of normal second trimester pregnancy',      N'Z34.8', N'Primary',     N'Uncomplicated 24-week singleton gestation.'),
    (N'APT-3006', N'Non-alcoholic fatty liver disease (NAFLD / NASH)',      N'K76.0', N'Confirmed',   N'Grade-2 fatty liver with mild transaminitis.'),
    (N'APT-3007', N'Predominantly allergic childhood bronchial asthma',     N'J45.0', N'Confirmed',   N'Mild-to-moderate persistent asthma exacerbation.'),
    (N'APT-3008', N'Derangement of medial meniscus due to old tear/injury', N'M23.2', N'Provisional', N'Right knee medial meniscal injury.'),
    (N'APT-3009', N'Chronic kidney disease, stage 3 (moderate)',            N'N18.3', N'Confirmed',   N'Hypertensive nephrosclerosis with eGFR 38 mL/min.'),
    (N'APT-3010', N'Lumbar intervertebral disc disorder with radiculopathy',N'M51.1', N'Confirmed',   N'L4-L5 disc prolapse with left L5 root compression.'),
    (N'APT-3011', N'Convalescent stage of dengue fever',                    N'A97.9', N'Confirmed',   N'Afebrile recovery phase with rising platelet count.'),
    (N'APT-3013', N'Gestational [pregnancy-induced] hypertension',          N'O13',   N'Provisional', N'Third-trimester new-onset hypertension under evaluation.');

    INSERT INTO dbo.Diagnoses (
        MedicalRecordId, DiagnosisName, ICD10Code, DiagnosisType, Notes, DiagnosedAt
    )
    SELECT
        mr.RecordId, sd.DiagnosisName, sd.ICD10Code, sd.DiagnosisType, sd.Notes, mr.VisitDate
    FROM @SeedDiagnoses sd
    INNER JOIN dbo.Appointments a ON a.AppointmentCode = sd.AppointmentCode
    INNER JOIN dbo.MedicalRecords mr ON mr.AppointmentId = a.AppointmentId
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Diagnoses dx
        WHERE dx.MedicalRecordId = mr.RecordId AND dx.ICD10Code = sd.ICD10Code
    );

    /* -------------------------------------------------------------------------
       12. SEED 10 MEDICINE CATEGORIES, 15 BANGLADESHI MEDICINES & 15 STOCK BATCHES
       ------------------------------------------------------------------------- */
    DECLARE @SeedCategories TABLE (
        CategoryName NVARCHAR(100) PRIMARY KEY,
        Description  NVARCHAR(300) NOT NULL
    );

    INSERT INTO @SeedCategories VALUES
    (N'Analgesic & Antipyretic',        N'Fever, headache, musculoskeletal pain & anti-inflammatory relief'),
    (N'Antibiotic & Antimicrobial',     N'Systemic and topical antibacterial therapy'),
    (N'Anti-Ulcerant & PPI',            N'Proton pump inhibitors and gastric mucosal protectants'),
    (N'Cardiovascular & Antihypertensive', N'Beta-blockers, CCBs, ARBs, statins & antianginal medicines'),
    (N'Antidiabetic',                   N'Oral hypoglycemic agents and glycemic regulators'),
    (N'Antihistamine & Anti-Allergic',  N'Second-generation antihistamines for allergic rhinitis & urticaria'),
    (N'Respiratory & Bronchodilator',   N'Leukotriene receptor antagonists, inhalers & asthma controllers'),
    (N'Vitamin, Calcium & Hematinic',   N'Micronutrients, coral calcium, vitamin D3 & pregnancy supplements'),
    (N'Neurological & Antimigraine',    N'Neuropathic pain modulators, anticonvulsants & migraine prophylaxis'),
    (N'Hepatoprotective & GI Care',     N'Ursodeoxycholic acid and hepatobiliary supportive therapy');

    INSERT INTO dbo.MedicineCategories (CategoryName, Description)
    SELECT sc.CategoryName, sc.Description
    FROM @SeedCategories sc
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.MedicineCategories mc WHERE mc.CategoryName = sc.CategoryName
    );

    DECLARE @SeedMedicines TABLE (
        MedicineName           NVARCHAR(150) PRIMARY KEY,
        GenericName            NVARCHAR(150) NOT NULL,
        BrandName              NVARCHAR(150) NOT NULL,
        Manufacturer           NVARCHAR(100) NOT NULL,
        CategoryName           NVARCHAR(100) NOT NULL,
        Strength               NVARCHAR(30)  NOT NULL,
        Form                   NVARCHAR(30)  NOT NULL,
        UnitPrice              DECIMAL(10,2) NOT NULL,
        UnitsPerStrip          INT           NOT NULL,
        RequiresPrescription   BIT           NOT NULL,
        DrugRegistrationNumber NVARCHAR(30)  NOT NULL,
        BatchNumber            NVARCHAR(50)  NOT NULL,
        QuantityInStock        INT           NOT NULL,
        ReorderLevel           INT           NOT NULL,
        MonthsToExpiry         INT           NOT NULL
    );

    INSERT INTO @SeedMedicines VALUES
    (N'Napa Extend 665mg',   N'Paracetamol Sustained Release',       N'Napa Extend',   N'Beximco Pharmaceuticals Ltd.',    N'Analgesic & Antipyretic',           N'665 mg',       N'Tablet',  2.00, 12, 0, N'DAR-012-0451', N'BEX-2601', 420, 30, 18),
    (N'Tori 90mg',           N'Etoricoxib',                          N'Tori',          N'Square Pharmaceuticals PLC',      N'Analgesic & Antipyretic',           N'90 mg',        N'Tablet', 12.00, 10, 1, N'DAR-001-3201', N'SQR-2602', 180, 25, 20),
    (N'Azithrocin 500mg',    N'Azithromycin Dihydrate',              N'Azithrocin',    N'Square Pharmaceuticals PLC',      N'Antibiotic & Antimicrobial',        N'500 mg',       N'Tablet', 35.00,  6, 1, N'DAR-001-2145', N'SQR-2603',  18, 25, 14), -- Low stock alert item
    (N'Cef-3 200mg',         N'Cefixime Trihydrate',                 N'Cef-3',         N'Square Pharmaceuticals PLC',      N'Antibiotic & Antimicrobial',        N'200 mg',       N'Capsule',35.00,  7, 1, N'DAR-001-2190', N'SQR-2604', 150, 25,  2), -- Near expiry alert item
    (N'Sergel 20mg',         N'Esomeprazole Magnesium Trihydrate',   N'Sergel',        N'Healthcare Pharmaceuticals Ltd.', N'Anti-Ulcerant & PPI',               N'20 mg',        N'Capsule', 7.00, 10, 0, N'DAR-045-1102', N'HPL-2605', 500, 40, 22),
    (N'Maxpro 20mg',         N'Esomeprazole',                        N'Maxpro',        N'Renata Limited',                  N'Anti-Ulcerant & PPI',               N'20 mg',        N'Tablet',  7.00, 14, 0, N'DAR-018-0921', N'REN-2606', 320, 30, 19),
    (N'Bizoran 5/20mg',      N'Amlodipine + Olmesartan Medoxomil',   N'Bizoran',       N'Beximco Pharmaceuticals Ltd.',    N'Cardiovascular & Antihypertensive', N'5mg/20mg',     N'Tablet', 12.00, 10, 1, N'DAR-012-1844', N'BEX-2607', 240, 25, 16),
    (N'Losart 50mg',         N'Losartan Potassium',                  N'Losart',        N'Incepta Pharmaceuticals Ltd.',    N'Cardiovascular & Antihypertensive', N'50 mg',        N'Tablet',  8.00, 10, 1, N'DAR-033-0765', N'INC-2608', 210, 25, 15),
    (N'Atova 10mg',          N'Atorvastatin Calcium',                N'Atova',         N'Beximco Pharmaceuticals Ltd.',    N'Cardiovascular & Antihypertensive', N'10 mg',        N'Tablet', 10.00, 10, 1, N'DAR-012-1609', N'BEX-2609', 260, 25, 17),
    (N'Comet 500mg',         N'Metformin Hydrochloride',             N'Comet',         N'Square Pharmaceuticals PLC',      N'Antidiabetic',                      N'500 mg',       N'Tablet',  4.00, 10, 1, N'DAR-001-0887', N'SQR-2610', 380, 30, 21),
    (N'Fexo 120mg',          N'Fexofenadine Hydrochloride',          N'Fexo',          N'Square Pharmaceuticals PLC',      N'Antihistamine & Anti-Allergic',     N'120 mg',       N'Tablet',  8.00, 10, 0, N'DAR-001-1904', N'SQR-2611',  12, 20, 12), -- Low stock alert item
    (N'Monas 10mg',          N'Montelukast Sodium',                  N'Monas',         N'ACME Laboratories Ltd.',          N'Respiratory & Bronchodilator',      N'10 mg',        N'Tablet', 16.00, 15, 1, N'DAR-022-3310', N'ACM-2612', 190, 25, 16),
    (N'Coralcal-D',          N'Calcium Carbonate + Vitamin D3',      N'Coralcal-D',    N'Radiant Pharmaceuticals Ltd.',    N'Vitamin, Calcium & Hematinic',      N'500mg+200IU',  N'Tablet', 15.00, 15, 0, N'DAR-089-0412', N'RAD-2613', 275, 25, 18),
    (N'Pregaba 75mg',        N'Pregabalin',                          N'Pregaba',       N'Opsonin Pharma Ltd.',             N'Neurological & Antimigraine',       N'75 mg',        N'Capsule',16.00, 10, 1, N'DAR-015-4412', N'OPS-2614',  14, 20,  2), -- Low stock & near expiry
    (N'Urso 300mg',          N'Ursodeoxycholic Acid',                N'Urso',          N'Square Pharmaceuticals PLC',      N'Hepatoprotective & GI Care',        N'300 mg',       N'Tablet', 32.00, 10, 1, N'DAR-001-5120', N'SQR-2615', 160, 20, 15);

    INSERT INTO dbo.Medicines (
        MedicineName, GenericName, BrandName, Manufacturer, CategoryId,
        Strength, Form, UnitPrice, UnitsPerStrip, RequiresPrescription,
        DrugRegistrationNumber, IsActive, IsDeleted, DeletedAt
    )
    SELECT
        sm.MedicineName, sm.GenericName, sm.BrandName, sm.Manufacturer, mc.CategoryId,
        sm.Strength, sm.Form, sm.UnitPrice, sm.UnitsPerStrip, sm.RequiresPrescription,
        sm.DrugRegistrationNumber, 1, 0, NULL
    FROM @SeedMedicines sm
    INNER JOIN dbo.MedicineCategories mc ON mc.CategoryName = sm.CategoryName
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Medicines m WHERE m.MedicineName = sm.MedicineName
    );

    INSERT INTO dbo.MedicineStocks (
        MedicineId, BatchNumber, QuantityInStock, PurchasePrice,
        ExpiryDate, ManufactureDate, SupplierName, ReceivedDate, ReorderLevel
    )
    SELECT
        m.MedicineId,
        sm.BatchNumber,
        sm.QuantityInStock,
        ROUND(sm.UnitPrice * 0.78, 2),
        DATEADD(MONTH, sm.MonthsToExpiry, @NowUtc),
        DATEADD(MONTH, -4, @NowUtc),
        sm.Manufacturer,
        DATEADD(DAY, -20, @NowUtc),
        sm.ReorderLevel
    FROM @SeedMedicines sm
    INNER JOIN dbo.Medicines m ON m.MedicineName = sm.MedicineName
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.MedicineStocks ms
        WHERE ms.MedicineId = m.MedicineId AND ms.BatchNumber = sm.BatchNumber
    );

    /* -------------------------------------------------------------------------
       13. SEED 12 PRESCRIPTIONS & 24 PRESCRIPTION ITEMS
           - Linked 1-to-1 with the 12 MedicalRecords (matching PatientId & DoctorId).
           - 8 Dispensed (IsDispensed = 1) + 4 Undispensed (IsDispensed = 0).
       ------------------------------------------------------------------------- */
    DECLARE @SeedPrescriptions TABLE (
        PrescriptionCode NVARCHAR(20)  PRIMARY KEY,
        AppointmentCode  NVARCHAR(20)  NOT NULL,
        AdviceNotes      NVARCHAR(MAX) NOT NULL,
        IsDispensed      BIT           NOT NULL,
        Med1Name         NVARCHAR(150) NOT NULL,
        Med1Dosage       NVARCHAR(20)  NOT NULL,
        Med1Frequency    NVARCHAR(50)  NOT NULL,
        Med1Duration     NVARCHAR(50)  NOT NULL,
        Med1Qty          INT           NOT NULL,
        Med1Instructions NVARCHAR(200) NOT NULL,
        Med2Name         NVARCHAR(150) NOT NULL,
        Med2Dosage       NVARCHAR(20)  NOT NULL,
        Med2Frequency    NVARCHAR(50)  NOT NULL,
        Med2Duration     NVARCHAR(50)  NOT NULL,
        Med2Qty          INT           NOT NULL,
        Med2Instructions NVARCHAR(200) NOT NULL
    );

    INSERT INTO @SeedPrescriptions VALUES
    (N'RX-2026-4001', N'APT-3001', N'লবণ কম খাবেন, প্রতিদিন ৩০ মিনিট হাঁটবেন এবং নিয়মিত রক্তচাপ মাপবেন (Low-salt diet, daily 30-min walk & BP chart).', 1,
     N'Bizoran 5/20mg',   N'0+0+1', N'Once daily at night',   N'30 Days', 30, N'রাতে খাবারের পর ১টি ট্যাবলেট (After dinner)',
     N'Atova 10mg',       N'0+0+1', N'Once daily at bedtime', N'30 Days', 30, N'রাতে ঘুমানোর আগে ১টি ট্যাবলেট (At bedtime)'),

    (N'RX-2026-4002', N'APT-3002', N'পর্যাপ্ত ঘুম নিশ্চিত করবেন এবং অতিরিক্ত মোবাইল/কম্পিউটার স্ক্রিন এড়িয়ে চলবেন।', 1,
     N'Napa Extend 665mg',N'1+0+1', N'Twice daily SOS',       N'7 Days',  14, N'ভরা পেটে খাবেন (After meal when headache starts)',
     N'Sergel 20mg',      N'1+0+1', N'Twice daily',           N'14 Days', 28, N'খাবারের ৩০ মিনিট আগে (30 mins before meal)'),

    (N'RX-2026-4003', N'APT-3003', N'প্রচুর তরল খাবার, ডাবের পানি ও ওরস্যালাইন খাবেন। ব্যথার ওষুধ (NSAID) সম্পূর্ণ নিষেধ।', 1,
     N'Napa Extend 665mg',N'1+1+1', N'Every 8 hours',         N'5 Days',  15, N'জ্বর ১০০ ডিগ্রির বেশি হলে ভরা পেটে খাবেন',
     N'Comet 500mg',      N'1+0+1', N'Twice daily',           N'30 Days', 60, N'সকাল ও রাতে খাবারের সাথে (With meal)'),

    (N'RX-2026-4004', N'APT-3004', N'গোসলের সময় কানে যেন পানি না ঢোকে সেদিকে বিশেষ খেয়াল রাখবেন (Keep right ear dry).', 1,
     N'Cef-3 200mg',      N'1+0+1', N'Every 12 hours',        N'7 Days',  14, N'খাবারের পর ১টি ক্যাপসুল (After meal)',
     N'Fexo 120mg',       N'0+0+1', N'Once daily at night',   N'10 Days', 10, N'রাতে খাবারের পর ১টি ট্যাবলেট (After dinner)'),

    (N'RX-2026-4005', N'APT-3005', N'পুষ্টিকর খাবার ও পর্যাপ্ত বিশ্রাম নেবেন। বাম কাত হয়ে শোয়ার অভ্যাস করবেন।', 1,
     N'Coralcal-D',       N'0+1+0', N'Once daily after lunch',N'30 Days', 30, N'দুপুরে খাবারের পর ১টি ট্যাবলেট (After lunch)',
     N'Maxpro 20mg',      N'1+0+0', N'Once daily morning',    N'14 Days', 14, N'সকালে নাস্তার ৩০ মিনিট আগে (Before breakfast)'),

    (N'RX-2026-4006', N'APT-3006', N'চর্বিযুক্ত খাবার, ফাস্টফুড ও কোমল পানীয় বর্জন করবেন। ওজন নিয়ন্ত্রণে রাখবেন।', 1,
     N'Urso 300mg',       N'1+0+1', N'Twice daily',           N'30 Days', 60, N'সকাল ও রাতে খাবারের পর (After meal)',
     N'Sergel 20mg',      N'1+0+1', N'Twice daily',           N'14 Days', 28, N'খাবারের ৩০ মিনিট আগে (Before meal)'),

    (N'RX-2026-4007', N'APT-3007', N'ঠান্ডা বাতাস, ধুলাবালি ও ফ্রিজের পানি থেকে শিশুকে দূরে রাখবেন।', 1,
     N'Monas 10mg',       N'0+0+1', N'Once daily evening',    N'30 Days', 30, N'প্রতিদিন সন্ধ্যায় ১টি ট্যাবলেট (Every evening)',
     N'Azithrocin 500mg', N'1+0+0', N'Once daily',            N'3 Days',   6, N'দুপুরে খাবারের পর (After lunch)'),

    (N'RX-2026-4008', N'APT-3008', N'হাঁটু ভাঁজ করে বসা ও সিঁড়ি ভাঙা আপাতত এড়িয়ে চলবেন। বরফ সেঁক দেবেন।', 1,
     N'Tori 90mg',        N'0+0+1', N'Once daily after meal', N'10 Days', 10, N'রাতে ভরা পেটে খাবেন (After dinner)',
     N'Maxpro 20mg',      N'1+0+1', N'Twice daily',           N'10 Days', 20, N'খাবারের ৩০ মিনিট আগে (Before meal)'),

    (N'RX-2026-4009', N'APT-3009', N'দৈনিক পানির পরিমাপ মেনে চলবেন এবং পটাশিয়াম সমৃদ্ধ ফল সীমিত খাবেন।', 0,
     N'Losart 50mg',      N'1+0+1', N'Twice daily',           N'30 Days', 60, N'সকাল ও রাতে খাবারের পর (After meal)',
     N'Coralcal-D',       N'0+1+0', N'Once daily',            N'30 Days', 30, N'দুপুরে খাবারের সাথে (With lunch)'),

    (N'RX-2026-4010', N'APT-3010', N'সামনে ঝুঁকে ভারী কিছু তুলবেন না এবং শক্ত সমতল বিছানায় ঘুমাবেন।', 0,
     N'Pregaba 75mg',     N'0+0+1', N'Once daily at bedtime', N'21 Days', 21, N'রাতে ঘুমানোর আগে ১টি ক্যাপসুল (At bedtime)',
     N'Tori 90mg',        N'1+0+0', N'Once daily',            N'7 Days',   7, N'সকালে নাস্তার পর ভরা পেটে (After breakfast)'),

    (N'RX-2026-4011', N'APT-3011', N'ডেঙ্গু পরবর্তী দুর্বলতার জন্য পর্যাপ্ত পানি, স্যুপ ও ফলমূল খাবেন।', 0,
     N'Napa Extend 665mg',N'1+0+1', N'Twice daily SOS',       N'5 Days',  10, N'গায়ে ব্যথা বা জ্বর থাকলে ভরা পেটে খাবেন',
     N'Sergel 20mg',      N'1+0+0', N'Once daily morning',    N'10 Days', 10, N'সকালে খালি পেটে (Before breakfast)'),

    (N'RX-2026-4012', N'APT-3013', N'প্রতি ৪ ঘণ্টা পর পর রক্তচাপ ও গর্ভস্থ শিশুর নড়াচড়া পর্যবেক্ষণ করবেন।', 0,
     N'Coralcal-D',       N'0+1+0', N'Once daily',            N'30 Days', 30, N'দুপুরে খাবারের পর (After lunch)',
     N'Maxpro 20mg',      N'1+0+1', N'Twice daily',           N'14 Days', 28, N'খাবারের ৩০ মিনিট আগে (Before meal)');

    INSERT INTO dbo.Prescriptions (
        PrescriptionCode, MedicalRecordId, PatientId, DoctorId,
        PrescriptionDate, AdviceNotes, FollowUpDate, IsDispensed, CreatedAt
    )
    SELECT
        sp.PrescriptionCode,
        mr.RecordId,
        mr.PatientId,
        mr.DoctorId,
        mr.VisitDate,
        sp.AdviceNotes,
        mr.FollowUpDate,
        sp.IsDispensed,
        mr.CreatedAt
    FROM @SeedPrescriptions sp
    INNER JOIN dbo.Appointments a ON a.AppointmentCode = sp.AppointmentCode
    INNER JOIN dbo.MedicalRecords mr ON mr.AppointmentId = a.AppointmentId
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Prescriptions pr WHERE pr.PrescriptionCode = sp.PrescriptionCode
    );

    -- Insert 24 PrescriptionItems (2 items per Prescription)
    INSERT INTO dbo.PrescriptionItems (
        PrescriptionId, MedicineId, DosageInstruction, Frequency, Duration, Quantity, Instructions, Route
    )
    SELECT
        pr.PrescriptionId, m1.MedicineId, sp.Med1Dosage, sp.Med1Frequency, sp.Med1Duration, sp.Med1Qty, sp.Med1Instructions, N'Oral'
    FROM @SeedPrescriptions sp
    INNER JOIN dbo.Prescriptions pr ON pr.PrescriptionCode = sp.PrescriptionCode
    INNER JOIN dbo.Medicines m1 ON m1.MedicineName = sp.Med1Name
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.PrescriptionItems pi WHERE pi.PrescriptionId = pr.PrescriptionId AND pi.MedicineId = m1.MedicineId
    )
    UNION ALL
    SELECT
        pr.PrescriptionId, m2.MedicineId, sp.Med2Dosage, sp.Med2Frequency, sp.Med2Duration, sp.Med2Qty, sp.Med2Instructions, N'Oral'
    FROM @SeedPrescriptions sp
    INNER JOIN dbo.Prescriptions pr ON pr.PrescriptionCode = sp.PrescriptionCode
    INNER JOIN dbo.Medicines m2 ON m2.MedicineName = sp.Med2Name
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.PrescriptionItems pi WHERE pi.PrescriptionId = pr.PrescriptionId AND pi.MedicineId = m2.MedicineId
    );

    /* -------------------------------------------------------------------------
       14. SEED 12 PHARMACY ORDERS & 20 PHARMACY ORDER ITEMS
           - 8 linked to the 8 dispensed prescriptions + 4 OPD pharmacy orders.
           - TotalAmount matches SUM(PharmacyOrderItems.Subtotal) exactly.
       ------------------------------------------------------------------------- */
    DECLARE @SeedPharmOrders TABLE (
        OrderCode        NVARCHAR(20)  PRIMARY KEY,
        PatientCode      NVARCHAR(20)  NOT NULL,
        PrescriptionCode NVARCHAR(20)  NULL,
        DayOffset        INT           NOT NULL,
        DiscountAmount   DECIMAL(10,2) NOT NULL,
        Status           NVARCHAR(20)  NOT NULL,
        Med1Name         NVARCHAR(150) NOT NULL,
        Med1Qty          INT           NOT NULL,
        Med2Name         NVARCHAR(150) NULL,
        Med2Qty          INT           NULL
    );

    INSERT INTO @SeedPharmOrders VALUES
    (N'PHO-5001', N'PAT-2001', N'RX-2026-4001', -5, 20.00, N'Delivered',  N'Bizoran 5/20mg',    30, N'Atova 10mg',       30),
    (N'PHO-5002', N'PAT-2004', N'RX-2026-4002', -4,  0.00, N'Delivered',  N'Napa Extend 665mg', 14, N'Sergel 20mg',      28),
    (N'PHO-5003', N'PAT-2003', N'RX-2026-4003', -4,  0.00, N'Delivered',  N'Napa Extend 665mg', 15, N'Comet 500mg',      60),
    (N'PHO-5004', N'PAT-2010', N'RX-2026-4004', -3, 10.00, N'Delivered',  N'Cef-3 200mg',       14, N'Fexo 120mg',       10),
    (N'PHO-5005', N'PAT-2002', N'RX-2026-4005', -3,  0.00, N'Delivered',  N'Coralcal-D',        30, N'Maxpro 20mg',      14),
    (N'PHO-5006', N'PAT-2006', N'RX-2026-4006', -2, 50.00, N'Delivered',  N'Urso 300mg',        30, N'Sergel 20mg',      28),
    (N'PHO-5007', N'PAT-2009', N'RX-2026-4007', -2,  0.00, N'Delivered',  N'Monas 10mg',        30, N'Azithrocin 500mg',  6),
    (N'PHO-5008', N'PAT-2007', N'RX-2026-4008', -1,  0.00, N'Delivered',  N'Tori 90mg',         10, N'Maxpro 20mg',      20),
    (N'PHO-5009', N'PAT-2008', N'RX-2026-4009', -1,  0.00, N'Ready',      N'Losart 50mg',       30, NULL,               NULL),
    (N'PHO-5010', N'PAT-2011', N'RX-2026-4010',  0,  0.00, N'Processing', N'Pregaba 75mg',      14, NULL,               NULL),
    (N'PHO-5011', N'PAT-2012', N'RX-2026-4011',  0,  0.00, N'Pending',    N'Napa Extend 665mg', 10, NULL,               NULL),
    (N'PHO-5012', N'PAT-2014', NULL,            -1,  0.00, N'Delivered',  N'Sergel 20mg',       20, NULL,               NULL);

    INSERT INTO dbo.PharmacyOrders (
        OrderCode, PatientId, PrescriptionId, OrderDate,
        TotalAmount, DiscountAmount, PaidAmount, Status, ProcessedByUserId, CreatedAt
    )
    SELECT
        spo.OrderCode,
        p.PatientId,
        pr.PrescriptionId,
        DATEADD(DAY, spo.DayOffset, @NowUtc),
        (m1.UnitPrice * spo.Med1Qty) + ISNULL(m2.UnitPrice * spo.Med2Qty, 0.00),
        spo.DiscountAmount,
        CASE WHEN spo.Status = N'Delivered'
             THEN (m1.UnitPrice * spo.Med1Qty) + ISNULL(m2.UnitPrice * spo.Med2Qty, 0.00) - spo.DiscountAmount
             ELSE 0.00
        END,
        spo.Status,
        @PharmacistUserId,
        DATEADD(DAY, spo.DayOffset, @NowUtc)
    FROM @SeedPharmOrders spo
    INNER JOIN dbo.Patients p ON p.PatientCode = spo.PatientCode
    LEFT JOIN dbo.Prescriptions pr ON pr.PrescriptionCode = spo.PrescriptionCode
    INNER JOIN dbo.Medicines m1 ON m1.MedicineName = spo.Med1Name
    LEFT JOIN dbo.Medicines m2 ON m2.MedicineName = spo.Med2Name
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.PharmacyOrders po WHERE po.OrderCode = spo.OrderCode
    );

    -- Insert 20 PharmacyOrderItems (12 Med1 + 8 Med2)
    INSERT INTO dbo.PharmacyOrderItems (
        PharmacyOrderId, MedicineId, StockId, Quantity, UnitPrice, Subtotal
    )
    SELECT
        po.PharmacyOrderId,
        m1.MedicineId,
        (SELECT TOP 1 ms.StockId FROM dbo.MedicineStocks ms WHERE ms.MedicineId = m1.MedicineId ORDER BY ms.StockId),
        spo.Med1Qty,
        m1.UnitPrice,
        m1.UnitPrice * spo.Med1Qty
    FROM @SeedPharmOrders spo
    INNER JOIN dbo.PharmacyOrders po ON po.OrderCode = spo.OrderCode
    INNER JOIN dbo.Medicines m1 ON m1.MedicineName = spo.Med1Name
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.PharmacyOrderItems poi
        WHERE poi.PharmacyOrderId = po.PharmacyOrderId AND poi.MedicineId = m1.MedicineId
    )
    UNION ALL
    SELECT
        po.PharmacyOrderId,
        m2.MedicineId,
        (SELECT TOP 1 ms.StockId FROM dbo.MedicineStocks ms WHERE ms.MedicineId = m2.MedicineId ORDER BY ms.StockId),
        spo.Med2Qty,
        m2.UnitPrice,
        m2.UnitPrice * spo.Med2Qty
    FROM @SeedPharmOrders spo
    INNER JOIN dbo.PharmacyOrders po ON po.OrderCode = spo.OrderCode
    INNER JOIN dbo.Medicines m2 ON m2.MedicineName = spo.Med2Name
    WHERE spo.Med2Name IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM dbo.PharmacyOrderItems poi
        WHERE poi.PharmacyOrderId = po.PharmacyOrderId AND poi.MedicineId = m2.MedicineId
    );

    /* -------------------------------------------------------------------------
       15. SEED 15 DIAGNOSTIC LAB TESTS, 12 LAB ORDERS, 24 ITEMS & 16 RESULTS
           - Respects composite unique constraint UQ_LabOrderItems(LabOrderId, LabTestId).
           - Keeps LabOrders.SampleCollectedBy NULL while populating SampleCollectedByUserId
             so EF Core int? mapping does not clash with SQL NVARCHAR(100).
       ------------------------------------------------------------------------- */
    DECLARE @SeedLabTests TABLE (
        TestCode            NVARCHAR(20)  PRIMARY KEY,
        TestName            NVARCHAR(100) NOT NULL,
        Category            NVARCHAR(50)  NOT NULL,
        SampleType          NVARCHAR(50)  NOT NULL,
        Price               DECIMAL(10,2) NOT NULL,
        NormalRangeMin      DECIMAL(10,2) NULL,
        NormalRangeMax      DECIMAL(10,2) NULL,
        Unit                NVARCHAR(20)  NULL,
        TurnaroundTimeHours INT           NOT NULL
    );

    INSERT INTO @SeedLabTests VALUES
    (N'CBC-001', N'Complete Blood Count (CBC) with ESR',     N'Hematology',   N'Whole Blood (EDTA)', 500.00,  12.00,  16.50, N'g/dL',  4),
    (N'DNG-002', N'Dengue NS1 Antigen (ELISA)',              N'Serology',     N'Serum',              300.00,   0.00,   0.90, N'Index', 2),
    (N'FBS-003', N'Fasting Plasma Glucose (FBS)',            N'Biochemistry', N'Fluoride Plasma',    200.00,   3.90,   5.60, N'mmol/L',3),
    (N'HBA-004', N'HbA1c (Glycosylated Hemoglobin)',         N'Biochemistry', N'Whole Blood (EDTA)',1000.00,   4.00,   5.60, N'%',     6),
    (N'LIP-005', N'Fasting Lipid Profile (Complete)',        N'Biochemistry', N'Fasting Serum',     1200.00, 120.00, 200.00, N'mg/dL', 6),
    (N'CRT-006', N'Serum Creatinine with eGFR',              N'Biochemistry', N'Serum',              350.00,   0.60,   1.20, N'mg/dL', 4),
    (N'SGP-007', N'SGPT (ALT) - Hepatic Transaminase',       N'Biochemistry', N'Serum',              400.00,   7.00,  45.00, N'U/L',   4),
    (N'BIL-008', N'Serum Bilirubin (Total & Direct)',        N'Biochemistry', N'Serum',              350.00,   0.20,   1.20, N'mg/dL', 4),
    (N'TSH-009', N'Thyroid Stimulating Hormone (TSH)',       N'Immunology',   N'Serum',              900.00,   0.40,   4.50, N'mIU/L', 8),
    (N'URN-010', N'Urine R/M/E (Routine Microscopic Exam)',  N'Pathology',    N'Midstream Urine',    250.00,   0.00,   5.00, N'/HPF',  3),
    (N'CRP-011', N'C-Reactive Protein (CRP Quantitative)',   N'Immunology',   N'Serum',              600.00,   0.00,   6.00, N'mg/L',  4),
    (N'TRP-012', N'High-Sensitivity Troponin-I (hs-TnI)',    N'Biochemistry', N'Serum',             1500.00,   0.00,   0.04, N'ng/mL', 2),
    (N'CXR-013', N'Digital Chest X-Ray P/A View',            N'Radiology',    N'Imaging',            600.00,   NULL,   NULL, NULL,     2),
    (N'ECG-014', N'12-Lead Digital Electrocardiogram (ECG)', N'Cardiology',   N'Tracing',            400.00,  60.00, 100.00, N'bpm',   1),
    (N'USG-015', N'Ultrasonography of Whole Abdomen',        N'Radiology',    N'Imaging',           1500.00,   NULL,   NULL, NULL,     3);

    INSERT INTO dbo.LabTests (
        TestName, TestCode, Category, SampleType, Price,
        NormalRangeMin, NormalRangeMax, Unit, TurnaroundTimeHours, IsActive, IsDeleted, DeletedAt
    )
    SELECT
        slt.TestName, slt.TestCode, slt.Category, slt.SampleType, slt.Price,
        slt.NormalRangeMin, slt.NormalRangeMax, slt.Unit, slt.TurnaroundTimeHours, 1, 0, NULL
    FROM @SeedLabTests slt
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.LabTests lt WHERE lt.TestCode = slt.TestCode
    );

    DECLARE @SeedLabOrders TABLE (
        LabOrderCode    NVARCHAR(20) PRIMARY KEY,
        AppointmentCode NVARCHAR(20) NULL,
        PatientCode     NVARCHAR(20) NOT NULL,
        DoctorCode      NVARCHAR(20) NOT NULL,
        DayOffset       INT          NOT NULL,
        Status          NVARCHAR(20) NOT NULL,
        IsPaid          BIT          NOT NULL,
        Test1Code       NVARCHAR(20) NOT NULL,
        Test2Code       NVARCHAR(20) NOT NULL
    );

    INSERT INTO @SeedLabOrders VALUES
    (N'LAB-5001', N'APT-3001', N'PAT-2001', N'DOC-1001', -5, N'Completed',       1, N'LIP-005', N'ECG-014'),
    (N'LAB-5002', N'APT-3003', N'PAT-2003', N'DOC-1003', -4, N'Completed',       1, N'CBC-001', N'DNG-002'),
    (N'LAB-5003', N'APT-3003', N'PAT-2003', N'DOC-1003', -3, N'Completed',       1, N'FBS-003', N'HBA-004'),
    (N'LAB-5004', N'APT-3005', N'PAT-2002', N'DOC-1005', -3, N'Completed',       1, N'CBC-001', N'USG-015'),
    (N'LAB-5005', N'APT-3006', N'PAT-2006', N'DOC-1006', -2, N'Completed',       1, N'SGP-007', N'BIL-008'),
    (N'LAB-5006', N'APT-3009', N'PAT-2008', N'DOC-1009', -1, N'Completed',       1, N'CRT-006', N'URN-010'),
    (N'LAB-5007', N'APT-3011', N'PAT-2012', N'DOC-1003',  0, N'Completed',       1, N'CBC-001', N'CRP-011'),
    (N'LAB-5008', NULL,        N'PAT-2005', N'DOC-1001',  0, N'InProgress',      1, N'TRP-012', N'ECG-014'),
    (N'LAB-5009', N'APT-3013', N'PAT-2015', N'DOC-1005',  0, N'SampleCollected', 1, N'URN-010', N'USG-015'),
    (N'LAB-5010', N'APT-3007', N'PAT-2009', N'DOC-1007',  0, N'SampleCollected', 1, N'CBC-001', N'CXR-013'),
    (N'LAB-5011', N'APT-3010', N'PAT-2011', N'DOC-1010',  0, N'Ordered',         0, N'FBS-003', N'CRT-006'),
    (N'LAB-5012', NULL,        N'PAT-2014', N'DOC-1006', -1, N'Cancelled',       0, N'SGP-007', N'USG-015');

    INSERT INTO dbo.LabOrders (
        LabOrderCode, PatientId, DoctorId, MedicalRecordId, OrderDate,
        Status, TotalAmount, IsPaid, SampleCollectedAt, SampleCollectedByUserId, SampleCollectedBy
    )
    SELECT
        slo.LabOrderCode,
        p.PatientId,
        d.DoctorId,
        mr.RecordId,
        DATEADD(DAY, slo.DayOffset, @NowUtc),
        slo.Status,
        t1.Price + t2.Price,
        slo.IsPaid,
        CASE WHEN slo.Status IN (N'SampleCollected', N'InProgress', N'Completed')
             THEN DATEADD(MINUTE, 30, DATEADD(DAY, slo.DayOffset, @NowUtc))
             ELSE NULL
        END,
        CASE WHEN slo.Status IN (N'SampleCollected', N'InProgress', N'Completed')
             THEN @LabTechUserId
             ELSE NULL
        END,
        NULL -- Kept NULL so EF Core LabOrder.SampleCollectedBy (int?) does not fail on NVARCHAR(100)
    FROM @SeedLabOrders slo
    INNER JOIN dbo.Patients p ON p.PatientCode = slo.PatientCode
    INNER JOIN dbo.Doctors d ON d.DoctorCode = slo.DoctorCode
    LEFT JOIN dbo.Appointments a ON a.AppointmentCode = slo.AppointmentCode
    LEFT JOIN dbo.MedicalRecords mr ON mr.AppointmentId = a.AppointmentId
    INNER JOIN dbo.LabTests t1 ON t1.TestCode = slo.Test1Code
    INNER JOIN dbo.LabTests t2 ON t2.TestCode = slo.Test2Code
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.LabOrders lo WHERE lo.LabOrderCode = slo.LabOrderCode
    );

    -- Insert 24 LabOrderItems (2 distinct tests per LabOrder)
    INSERT INTO dbo.LabOrderItems (LabOrderId, LabTestId, Price, Status, CreatedAt)
    SELECT
        lo.LabOrderId, t1.LabTestId, t1.Price,
        CASE WHEN slo.Status = N'Completed' THEN N'Completed' ELSE N'Pending' END,
        lo.OrderDate
    FROM @SeedLabOrders slo
    INNER JOIN dbo.LabOrders lo ON lo.LabOrderCode = slo.LabOrderCode
    INNER JOIN dbo.LabTests t1 ON t1.TestCode = slo.Test1Code
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.LabOrderItems loi WHERE loi.LabOrderId = lo.LabOrderId AND loi.LabTestId = t1.LabTestId
    )
    UNION ALL
    SELECT
        lo.LabOrderId, t2.LabTestId, t2.Price,
        CASE WHEN slo.Status = N'Completed' THEN N'Completed' ELSE N'Pending' END,
        lo.OrderDate
    FROM @SeedLabOrders slo
    INNER JOIN dbo.LabOrders lo ON lo.LabOrderCode = slo.LabOrderCode
    INNER JOIN dbo.LabTests t2 ON t2.TestCode = slo.Test2Code
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.LabOrderItems loi WHERE loi.LabOrderId = lo.LabOrderId AND loi.LabTestId = t2.LabTestId
    );

    -- Insert 16 LabResults (14 Verified for LAB-5001..LAB-5007 + 2 Pending for LAB-5008)
    DECLARE @SeedLabResults TABLE (
        LabOrderCode NVARCHAR(20)  NOT NULL,
        TestCode     NVARCHAR(20)  NOT NULL,
        ResultValue  NVARCHAR(100) NOT NULL,
        ResultNotes  NVARCHAR(500) NOT NULL,
        IsAbnormal   BIT           NOT NULL,
        Status       NVARCHAR(20)  NOT NULL,
        PRIMARY KEY (LabOrderCode, TestCode)
    );

    INSERT INTO @SeedLabResults VALUES
    (N'LAB-5001', N'LIP-005', N'Total Chol: 232 mg/dL, LDL: 154 mg/dL, TG: 215 mg/dL', N'Borderline high LDL and hypertriglyceridemia; statin therapy indicated.', 1, N'Verified'),
    (N'LAB-5001', N'ECG-014', N'84 bpm (Normal Sinus Rhythm)',                         N'Sinus rhythm with mild LVH voltage criteria; no acute ST-T elevation.',   0, N'Verified'),
    (N'LAB-5002', N'CBC-001', N'Hb: 13.8 g/dL, Platelets: 88,000/cmm, HCT: 43%',       N'Moderate thrombocytopenia; monitor serial platelet & hematocrit daily.',  1, N'Verified'),
    (N'LAB-5002', N'DNG-002', N'Positive (Index: 2.68)',                               N'Dengue NS1 antigen reactive; acute dengue infection confirmed.',          1, N'Verified'),
    (N'LAB-5003', N'FBS-003', N'8.20 mmol/L',                                          N'Elevated fasting plasma glucose.',                                        1, N'Verified'),
    (N'LAB-5003', N'HBA-004', N'7.50 %',                                               N'Suboptimal 3-month glycemic control; continue Metformin & diabetic diet.',1, N'Verified'),
    (N'LAB-5004', N'CBC-001', N'Hb: 11.8 g/dL, WBC: 8,400/cmm, Platelets: 245,000/cmm',N'Normal second-trimester hematological profile.',                          0, N'Verified'),
    (N'LAB-5004', N'USG-015', N'24 Weeks Single Live Intrauterine Fetus',              N'Normal fetal biometry, amniotic fluid index, and fundo-anterior placenta.',0, N'Verified'),
    (N'LAB-5005', N'SGP-007', N'72.0 U/L',                                             N'Mildly elevated ALT consistent with non-alcoholic steatohepatitis.',       1, N'Verified'),
    (N'LAB-5005', N'BIL-008', N'0.95 mg/dL',                                           N'Total serum bilirubin within normal reference range.',                     0, N'Verified'),
    (N'LAB-5006', N'CRT-006', N'1.85 mg/dL (eGFR: 38 mL/min/1.73m2)',                  N'Elevated serum creatinine consistent with CKD Stage 3b.',                  1, N'Verified'),
    (N'LAB-5006', N'URN-010', N'Albumin: Trace (+), Pus Cells: 2-3/HPF, RBC: Nil',     N'Trace proteinuria without active urinary tract infection.',                0, N'Verified'),
    (N'LAB-5007', N'CBC-001', N'Hb: 12.6 g/dL, Platelets: 165,000/cmm, HCT: 38%',      N'Platelet count recovered to normal limits in convalescent phase.',         0, N'Verified'),
    (N'LAB-5007', N'CRP-011', N'4.20 mg/L',                                            N'Within normal reference interval (< 6.0 mg/L).',                           0, N'Verified'),
    (N'LAB-5008', N'TRP-012', N'0.18 ng/mL',                                           N'Mildly elevated hs-Troponin-I; awaiting senior pathologist verification.', 1, N'Pending'),
    (N'LAB-5008', N'ECG-014', N'92 bpm (Lateral T-wave inversion)',                    N'Lateral lead T-wave inversion noted; correlate with serial troponin.',     1, N'Pending');

    INSERT INTO dbo.LabResults (
        LabOrderId, LabTestId, ResultValue, ResultNotes,
        IsAbnormal, VerifiedByUserId, ResultDate, Status
    )
    SELECT
        lo.LabOrderId,
        lt.LabTestId,
        slr.ResultValue,
        slr.ResultNotes,
        slr.IsAbnormal,
        CASE WHEN slr.Status = N'Verified' THEN @LabTechUserId ELSE NULL END,
        DATEADD(HOUR, 3, lo.OrderDate),
        slr.Status
    FROM @SeedLabResults slr
    INNER JOIN dbo.LabOrders lo ON lo.LabOrderCode = slr.LabOrderCode
    INNER JOIN dbo.LabTests lt ON lt.TestCode = slr.TestCode
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.LabResults lr
        WHERE lr.LabOrderId = lo.LabOrderId AND lr.LabTestId = lt.LabTestId
    );

    /* -------------------------------------------------------------------------
       16. SEED 12 BILLS, 24 BILL ITEMS & 12 PAYMENTS (BDT CURRENCY)
           - Strict arithmetic invariants:
             * BillItems.Amount = Quantity * UnitPrice
             * Bills.SubTotal = SUM(BillItems.Amount)
             * Bills.TotalAmount = SubTotal - DiscountAmount + VatAmount
             * Bills.PaidAmount = SUM(Payments.Amount WHERE Status = 'Success')
             * Bills.DueAmount = TotalAmount - PaidAmount
           - Includes bills & payments dated @Today so sp_GetBillingDashboard
             populates TodaysRevenue, TodaysBillsCreated, and TodaysPaymentsReceived.
       ------------------------------------------------------------------------- */
    DECLARE @SeedBills TABLE (
        BillCode       NVARCHAR(20)  PRIMARY KEY,
        PatientCode    NVARCHAR(20)  NOT NULL,
        DayOffset      INT           NOT NULL,
        BillType       NVARCHAR(20)  NOT NULL,
        DiscountAmount DECIMAL(10,2) NOT NULL,
        DiscountReason NVARCHAR(100) NULL,
        VatAmount      DECIMAL(10,2) NOT NULL,
        PaidAmount     DECIMAL(10,2) NOT NULL,
        Status         NVARCHAR(20)  NOT NULL,
        Item1Desc      NVARCHAR(200) NOT NULL,
        Item1Type      NVARCHAR(20)  NOT NULL,
        Item1Qty       INT           NOT NULL,
        Item1Unit      DECIMAL(10,2) NOT NULL,
        Item2Desc      NVARCHAR(200) NOT NULL,
        Item2Type      NVARCHAR(20)  NOT NULL,
        Item2Qty       INT           NOT NULL,
        Item2Unit      DECIMAL(10,2) NOT NULL
    );

    INSERT INTO @SeedBills VALUES
    -- 6 Paid bills (PaidAmount = TotalAmount, DueAmount = 0)
    (N'BILL-6001', N'PAT-2001',  0, N'Combined',    200.00, N'Corporate Health Card Concession', 0.00, 2900.00, N'Paid',
     N'Cardiology Specialist Consultation (Prof. Dr. M. A. S. Majumder)', N'Consultation', 1, 1500.00,
     N'Fasting Lipid Profile & 12-Lead Digital ECG Panel',                N'LabTest',      1, 1600.00),

    (N'BILL-6002', N'PAT-2003',  0, N'Combined',      0.00, NULL,                                0.00, 2300.00, N'Paid',
     N'Internal Medicine Specialist Consultation (Prof. Dr. ABM Abdullah)',N'Consultation', 1, 1500.00,
     N'CBC with ESR & Dengue NS1 Antigen ELISA Panel',                    N'LabTest',      1,  800.00),

    (N'BILL-6003', N'PAT-2002', -3, N'Combined',    100.00, N'Maternal Welfare Package Discount',0.00, 2700.00, N'Paid',
     N'Antenatal Follow-Up Consultation (Prof. Dr. Sayeba Akhter)',       N'Consultation', 1,  800.00,
     N'CBC & Whole Abdomen / Fetal Anomaly Ultrasonography',              N'LabTest',      1, 2000.00),

    (N'BILL-6004', N'PAT-2004', -4, N'Appointment',   0.00, NULL,                                0.00, 1726.00, N'Paid',
     N'Neurology Specialist Consultation (Prof. Dr. Quazi Deen Mohammad)',N'Consultation', 1, 1500.00,
     N'OPD Dispensed Medicines (Napa Extend & Sergel 20mg)',              N'Medicine',     1,  226.00),

    (N'BILL-6005', N'PAT-2006', -2, N'Combined',    150.00, N'Diagnostic Package Concession',    0.00, 1800.00, N'Paid',
     N'Hepatology Consultation (Prof. Dr. Mamun Al Mahtab Shwapnil)',     N'Consultation', 1, 1200.00,
     N'Liver Function Panel (SGPT & Serum Bilirubin)',                    N'LabTest',      1,  750.00),

    (N'BILL-6006', N'PAT-2010', -3, N'Pharmacy',      0.00, NULL,                                0.00, 2070.00, N'Paid',
     N'ENT Consultation & Aural Toileting (Prof. Dr. Pran Gopal Datta)',  N'Consultation', 1, 1500.00,
     N'Dispensed ENT Prescription (Cef-3 200mg & Fexo 120mg)',            N'Medicine',     1,  570.00),

    -- 3 PartiallyPaid bills (each has 2 installment payments in Payments table)
    (N'BILL-6007', N'PAT-2005',  0, N'Admission',  1500.00, N'Senior Citizen ICU Concession',    0.00, 25000.00, N'PartiallyPaid',
     N'Cardiac ICU Bed Charge (ICU-205A, 4 Days @ 9,500 BDT)',            N'RoomCharge',   4, 9500.00,
     N'High-Sensitivity Troponin-I & Serial ECG Monitoring',              N'LabTest',      1, 1900.00),

    (N'BILL-6008', N'PAT-2008', -1, N'Admission',  1000.00, N'Senior Citizen Welfare Discount',  0.00, 12000.00, N'PartiallyPaid',
     N'Renal HDU Bed Charge (HDU-502A, 3 Days @ 6,500 BDT)',              N'RoomCharge',   3, 6500.00,
     N'Nephrology Follow-Up & Renal Function Panel (Creatinine + Urine)', N'LabTest',      1, 1600.00),

    (N'BILL-6009', N'PAT-2007', -1, N'Admission',   500.00, N'Sports Injury Rehab Concession',   0.00,  4000.00, N'PartiallyPaid',
     N'Orthopedic Ward Bed Charge (W-202, 4 Days @ 1,500 BDT)',           N'RoomCharge',   4, 1500.00,
     N'Orthopedic Consultation & Knee Splint / Physiotherapy Support',    N'Consultation', 1, 1500.00),

    -- 2 Unpaid bills (PaidAmount = 0, DueAmount = TotalAmount)
    (N'BILL-6010', N'PAT-2015',  0, N'Admission',     0.00, NULL,                                0.00,     0.00, N'Unpaid',
     N'Maternity Single Cabin Bed (CAB-301, 2 Days @ 4,000 BDT)',         N'RoomCharge',   2, 4000.00,
     N'Antenatal Ultrasonography & Urine Protein Screening',              N'LabTest',      1, 1750.00),

    (N'BILL-6011', N'PAT-2011',  0, N'Appointment',   0.00, NULL,                                0.00,     0.00, N'Unpaid',
     N'Neurosurgery Specialist Consultation (Prof. Dr. Kanak Kanti Barua)',N'Consultation',1, 1500.00,
     N'Pre-procedural Fasting Blood Sugar & Creatinine Screening',        N'LabTest',      1,  550.00),

    -- 1 Cancelled bill
    (N'BILL-6012', N'PAT-2014', -1, N'LabTest',       0.00, N'Cancelled prior to sample draw',   0.00,     0.00, N'Cancelled',
     N'SGPT (ALT) Liver Enzyme Test',                                     N'LabTest',      1,  400.00,
     N'Ultrasonography of Whole Abdomen',                                 N'LabTest',      1, 1500.00);

    INSERT INTO dbo.Bills (
        BillCode, PatientId, BillDate, BillType,
        SubTotal, DiscountAmount, DiscountReason, VatAmount,
        TotalAmount, PaidAmount, DueAmount, Status,
        CreatedByUserId, CreatedAt
    )
    SELECT
        sb.BillCode,
        p.PatientId,
        DATEADD(DAY, sb.DayOffset, @NowUtc),
        sb.BillType,
        (sb.Item1Qty * sb.Item1Unit) + (sb.Item2Qty * sb.Item2Unit) AS SubTotal,
        sb.DiscountAmount,
        sb.DiscountReason,
        sb.VatAmount,
        ((sb.Item1Qty * sb.Item1Unit) + (sb.Item2Qty * sb.Item2Unit) - sb.DiscountAmount + sb.VatAmount) AS TotalAmount,
        sb.PaidAmount,
        CASE WHEN sb.Status = N'Cancelled'
             THEN 0.00
             ELSE ((sb.Item1Qty * sb.Item1Unit) + (sb.Item2Qty * sb.Item2Unit) - sb.DiscountAmount + sb.VatAmount) - sb.PaidAmount
        END AS DueAmount,
        sb.Status,
        @AccountantUserId,
        DATEADD(DAY, sb.DayOffset, @NowUtc)
    FROM @SeedBills sb
    INNER JOIN dbo.Patients p ON p.PatientCode = sb.PatientCode
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Bills b WHERE b.BillCode = sb.BillCode
    );

    -- Insert 24 BillItems (2 line items per Bill)
    INSERT INTO dbo.BillItems (
        BillId, ItemDescription, ItemType, ReferenceId, Quantity, UnitPrice, Amount
    )
    SELECT
        b.BillId, sb.Item1Desc, sb.Item1Type, NULL, sb.Item1Qty, sb.Item1Unit, (sb.Item1Qty * sb.Item1Unit)
    FROM @SeedBills sb
    INNER JOIN dbo.Bills b ON b.BillCode = sb.BillCode
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.BillItems bi WHERE bi.BillId = b.BillId AND bi.ItemDescription = sb.Item1Desc
    )
    UNION ALL
    SELECT
        b.BillId, sb.Item2Desc, sb.Item2Type, NULL, sb.Item2Qty, sb.Item2Unit, (sb.Item2Qty * sb.Item2Unit)
    FROM @SeedBills sb
    INNER JOIN dbo.Bills b ON b.BillCode = sb.BillCode
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.BillItems bi WHERE bi.BillId = b.BillId AND bi.ItemDescription = sb.Item2Desc
    );

    -- Insert 12 Payments (6 full payments for BILL-6001..6006 + 6 installment payments for BILL-6007..6009)
    DECLARE @SeedPayments TABLE (
        PaymentCode          NVARCHAR(20)  PRIMARY KEY,
        BillCode             NVARCHAR(20)  NOT NULL,
        DayOffset            INT           NOT NULL,
        Amount               DECIMAL(10,2) NOT NULL,
        PaymentMethod        NVARCHAR(30)  NOT NULL,
        TransactionReference NVARCHAR(100) NULL,
        MFSAccountNumber     NVARCHAR(20)  NULL,
        Status               NVARCHAR(20)  NOT NULL,
        Notes                NVARCHAR(300) NOT NULL
    );

    INSERT INTO @SeedPayments VALUES
    (N'PAY-7001', N'BILL-6001',  0,  2900.00, N'bKash',        N'BKX261108001BD',    N'01800000201', N'Success', N'Full settlement via bKash merchant QR at OPD counter.'),
    (N'PAY-7002', N'BILL-6002',  0,  2300.00, N'Cash',         NULL,                 NULL,           N'Success', N'Cash received at OPD billing desk.'),
    (N'PAY-7003', N'BILL-6003', -3,  2700.00, N'Nagad',        N'NGD261105003BD',    N'01800000202', N'Success', N'Antenatal package settled via Nagad MFS.'),
    (N'PAY-7004', N'BILL-6004', -4,  1726.00, N'Card',         N'POS-DBBL-482901',   NULL,           N'Success', N'NexusPay / Visa POS terminal payment.'),
    (N'PAY-7005', N'BILL-6005', -2,  1800.00, N'Rocket',       N'RKT261106005BD',    N'01800000206', N'Success', N'Settled via Dutch-Bangla Rocket mobile banking.'),
    (N'PAY-7006', N'BILL-6006', -3,  2070.00, N'Cash',         NULL,                 NULL,           N'Success', N'OPD consultation and pharmacy invoice paid in cash.'),
    (N'PAY-7007', N'BILL-6007', -3, 15000.00, N'BankTransfer', N'BEFTN-CBL-990107',  NULL,           N'Success', N'ICU admission initial deposit via City Bank BEFTN.'),
    (N'PAY-7008', N'BILL-6007',  0, 10000.00, N'bKash',        N'BKX261108008BD',    N'01800000205', N'Success', N'Second installment for Cardiac ICU stay.'),
    (N'PAY-7009', N'BILL-6008', -2,  7000.00, N'Cash',         NULL,                 NULL,           N'Success', N'Renal HDU admission advance deposit.'),
    (N'PAY-7010', N'BILL-6008', -1,  5000.00, N'Nagad',        N'NGD261107010BD',    N'01800000208', N'Success', N'Interim HDU payment via Nagad.'),
    (N'PAY-7011', N'BILL-6009', -2,  2500.00, N'Cash',         NULL,                 NULL,           N'Success', N'Orthopedic ward admission deposit.'),
    (N'PAY-7012', N'BILL-6009', -1,  1500.00, N'bKash',        N'BKX261107012BD',    N'01800000207', N'Success', N'Partial ward payment via bKash.');

    INSERT INTO dbo.Payments (
        PaymentCode, BillId, PaymentDate, Amount, PaymentMethod,
        TransactionReference, MFSAccountNumber, Status, ReceivedByUserId, Notes
    )
    SELECT
        spy.PaymentCode,
        b.BillId,
        DATEADD(DAY, spy.DayOffset, @NowUtc),
        spy.Amount,
        spy.PaymentMethod,
        spy.TransactionReference,
        spy.MFSAccountNumber,
        spy.Status,
        @AccountantUserId,
        spy.Notes
    FROM @SeedPayments spy
    INNER JOIN dbo.Bills b ON b.BillCode = spy.BillCode
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Payments py WHERE py.PaymentCode = spy.PaymentCode
    );

    /* -------------------------------------------------------------------------
       17. SEED 10 IN-APP NOTIFICATIONS & 10 AUDIT LOG ENTRIES
           - Channel is strictly 'InApp' (no external SMS/Email side effects).
       ------------------------------------------------------------------------- */
    DECLARE @SeedNotifications TABLE (
        Title         NVARCHAR(200)  PRIMARY KEY,
        TargetUser    NVARCHAR(50)   NOT NULL,
        Message       NVARCHAR(1000) NOT NULL,
        MessageBangla NVARCHAR(1000) NOT NULL,
        Type          NVARCHAR(30)   NOT NULL,
        IsRead        BIT            NOT NULL,
        ReferenceType NVARCHAR(50)   NOT NULL
    );

    INSERT INTO @SeedNotifications VALUES
    (N'Today OPD Queue Ready — Cardiology', N'Fardin',
     N'Appointment APT-3012 for Subrata Chakraborty is checked in and waiting for Prof. Dr. M. Abdullah Al Shafi Majumder.',
     N'রোগী সুব্রত চক্রবর্তীর অ্যাপয়েন্টমেন্ট (APT-3012) চেক-ইন সম্পন্ন হয়েছে।',
     N'AppointmentReminder', 0, N'Appointment'),

    (N'Critical Lab Result Pending Verification — LAB-5008', N'Fardin',
     N'High-Sensitivity Troponin-I result (0.18 ng/mL) for Lab Order LAB-5008 is flagged abnormal and awaits verification.',
     N'ল্যাব অর্ডার LAB-5008-এর ট্রপোনিন-আই রিপোর্ট (0.18 ng/mL) ভেরিফিকেশনের অপেক্ষায় রয়েছে।',
     N'LabResultReady', 0, N'LabOrder'),

    (N'Dengue NS1 Positive Alert — LAB-5002', N'Fardin',
     N'Verified lab report LAB-5002 confirms reactive Dengue NS1 antigen and platelet count 88,000/cmm for Mahmudul Hasan.',
     N'মাহমুদুল হাসানের ল্যাব রিপোর্ট (LAB-5002)-এ ডেঙ্গু NS1 পজিটিভ ও প্লাটিলেট ৮৮,০০০ পাওয়া গেছে।',
     N'LabResultReady', 1, N'LabOrder'),

    (N'Unpaid Maternity Cabin Invoice — BILL-6010', N'Fardin',
     N'Invoice BILL-6010 (BDT 9,750.00) for patient Tahmina Akter in Cabin CAB-301 is currently unpaid.',
     N'কেবিন CAB-301-এর রোগী তাহমিনা আক্তারের বিল BILL-6010 (৯,৭৫০ টাকা) বকেয়া রয়েছে।',
     N'PaymentDue', 0, N'Bill'),

    (N'Partially Paid Cardiac ICU Bill — BILL-6007', N'Fardin',
     N'BDT 25,000.00 received for BILL-6007; remaining balance BDT 13,400.00 is due prior to ICU discharge.',
     N'কার্ডিয়াক আইসিইউ বিল BILL-6007-এ ২৫,০০০ টাকা জমা হয়েছে; অবশিষ্ট ১৩,৪০০ টাকা বকেয়া।',
     N'PaymentDue', 0, N'Bill'),

    (N'Undispensed Prescription Ready — RX-2026-4009', N'Fardin',
     N'Prescription RX-2026-4009 from Prof. Dr. Harun-Ur Rashid is queued at the pharmacy counter for dispensing.',
     N'অধ্যাপক ডা. হারুন-অর রশিদের প্রেসক্রিপশন RX-2026-4009 ফার্মেসি কাউন্টারে প্রস্তুত রয়েছে।',
     N'PrescriptionReady', 0, N'Prescription'),

    (N'Low Pharmacy Stock Alert — Azithrocin 500mg', N'Fardin',
     N'Batch SQR-2603 (Azithrocin 500mg) has 18 units remaining, below the reorder threshold of 25 units.',
     N'অ্যাজিথ্রোসিন ৫০০ মি.গ্রা. (ব্যাচ SQR-2603)-এর মজুদ ১৮টিতে নেমে এসেছে; দ্রুত রি-অর্ডার প্রয়োজন।',
     N'General', 0, N'MedicineStock'),

    (N'Cardiac ICU Bed Occupied — ICU-205A', N'Fardin',
     N'Bed ICU-205A is allocated to inpatient Subrata Chakraborty under Cardiology care; ICU-205B remains available.',
     N'কার্ডিয়াক আইসিইউ বেড ICU-205A-তে রোগী ভর্তি রয়েছেন; ICU-205B খালি আছে।',
     N'BedAvailability', 1, N'Bed'),

    (N'Antenatal Appointment Confirmed — APT-3013', N'dr.sayeba.demo',
     N'Patient Tahmina Akter (PAT-2015) is confirmed for today morning antenatal consultation.',
     N'রোগী তাহমিনা আক্তার (PAT-2015) আজকের গাইনী ও প্রসূতি পরামর্শের জন্য নিশ্চিত হয়েছেন।',
     N'AppointmentReminder', 0, N'Appointment'),

    (N'In-Progress Dengue Follow-Up — APT-3011', N'dr.abmabdullah.demo',
     N'Patient Sadia Afrin (PAT-2012) is called into chamber with verified CBC report LAB-5007.',
     N'রোগী সাদিয়া আফরিন (PAT-2012) সিবিসি রিপোর্ট LAB-5007 সহ চেম্বারে প্রবেশ করেছেন।',
     N'AppointmentReminder', 1, N'Appointment');

    INSERT INTO dbo.Notifications (
        UserId, Title, Message, MessageBangla, Type, Channel,
        IsRead, SentAt, ReferenceType, ReferenceId, CreatedAt
    )
    SELECT
        ISNULL(u.Id, @AdminUserId),
        sn.Title,
        sn.Message,
        sn.MessageBangla,
        sn.Type,
        N'InApp',
        sn.IsRead,
        @NowUtc,
        sn.ReferenceType,
        1,
        @NowUtc
    FROM @SeedNotifications sn
    LEFT JOIN dbo.Users u ON u.UserName = sn.TargetUser
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.Notifications n WHERE n.Title = sn.Title
    );

    -- Seed 10 representative AuditLog entries
    DECLARE @SeedAuditLogs TABLE (
        Action     NVARCHAR(100) NOT NULL,
        EntityName NVARCHAR(100) NOT NULL,
        EntityId   NVARCHAR(50)  NOT NULL,
        NewValues  NVARCHAR(MAX) NOT NULL,
        PRIMARY KEY (Action, EntityName, EntityId)
    );

    INSERT INTO @SeedAuditLogs VALUES
    (N'Create',       N'Department',    N'Cardiology',    N'{"DepartmentName":"Cardiology","FloorNumber":"2"}'),
    (N'Create',       N'Doctor',        N'DOC-1001',      N'{"DoctorCode":"DOC-1001","Name":"Prof. Dr. M. Abdullah Al Shafi Majumder"}'),
    (N'Create',       N'Patient',       N'PAT-2001',      N'{"PatientCode":"PAT-2001","Name":"Tanvir Ahmed","Division":"Dhaka"}'),
    (N'Create',       N'Appointment',   N'APT-3001',      N'{"AppointmentCode":"APT-3001","DoctorCode":"DOC-1001","Status":"Completed"}'),
    (N'UpdateStatus', N'Appointment',   N'APT-3015',      N'{"Status":"Cancelled","CancelledReason":"Out-of-district travel"}'),
    (N'Create',       N'MedicalRecord', N'APT-3003',      N'{"PatientCode":"PAT-2003","Diagnosis":"Dengue fever (A97.0)"}'),
    (N'Create',       N'Prescription',  N'RX-2026-4001',  N'{"PrescriptionCode":"RX-2026-4001","IsDispensed":true}'),
    (N'Verify',       N'LabOrder',      N'LAB-5002',      N'{"LabOrderCode":"LAB-5002","Status":"Completed","VerifiedBy":"lab.tech.demo"}'),
    (N'Create',       N'Bill',          N'BILL-6001',     N'{"BillCode":"BILL-6001","TotalAmount":2900.00,"Status":"Paid"}'),
    (N'Create',       N'Payment',       N'PAY-7001',      N'{"PaymentCode":"PAY-7001","Method":"bKash","Amount":2900.00}');

    INSERT INTO dbo.AuditLogs (
        UserId, Action, EntityName, EntityId, OldValues, NewValues, IPAddress, UserAgent, Timestamp
    )
    SELECT
        @AdminUserId, sal.Action, sal.EntityName, sal.EntityId, NULL, sal.NewValues,
        N'127.0.0.1', N'SSMS-SeedScript/HMS-BD', @NowUtc
    FROM @SeedAuditLogs sal
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.AuditLogs al
        WHERE al.Action = sal.Action AND al.EntityName = sal.EntityName AND al.EntityId = sal.EntityId
    );

    /* -------------------------------------------------------------------------
       18. IN-TRANSACTION INTEGRITY & BUSINESS RULE ASSERTIONS
       ------------------------------------------------------------------------- */
    -- Assert 1: Exactly 10 verified seeded doctors exist
    IF (SELECT COUNT(*) FROM dbo.Doctors WHERE DoctorCode BETWEEN N'DOC-1001' AND N'DOC-1010' AND IsDeleted = 0) <> 10
        THROW 50010, N'VALIDATION FAILED: Expected exactly 10 verified seeded doctors (DOC-1001..DOC-1010).', 1;

    -- Assert 2: Every appointment's DepartmentId matches its assigned Doctor's DepartmentId
    IF EXISTS (
        SELECT 1 FROM dbo.Appointments a
        INNER JOIN dbo.Doctors d ON a.DoctorId = d.DoctorId
        WHERE a.DepartmentId <> d.DepartmentId
    )
        THROW 50011, N'VALIDATION FAILED: Appointment DepartmentId mismatch with Doctor DepartmentId.', 1;

    -- Assert 3: Every Cancelled appointment has a non-empty CancelledReason
    IF EXISTS (
        SELECT 1 FROM dbo.Appointments
        WHERE Status = N'Cancelled' AND (CancelledReason IS NULL OR LTRIM(RTRIM(CancelledReason)) = N'')
    )
        THROW 50012, N'VALIDATION FAILED: Cancelled appointment is missing CancelledReason.', 1;

    -- Assert 4: Bill SubTotal, TotalAmount, PaidAmount, and DueAmount agree with BillItems and Payments
    IF EXISTS (
        SELECT 1
        FROM dbo.Bills b
        OUTER APPLY (SELECT ISNULL(SUM(bi.Amount), 0.00) AS ItemsSum FROM dbo.BillItems bi WHERE bi.BillId = b.BillId) x
        OUTER APPLY (SELECT ISNULL(SUM(py.Amount), 0.00) AS PaidSum FROM dbo.Payments py WHERE py.BillId = b.BillId AND py.Status = N'Success') y
        WHERE b.SubTotal <> x.ItemsSum
           OR b.TotalAmount <> (b.SubTotal - b.DiscountAmount + b.VatAmount)
           OR b.PaidAmount <> y.PaidSum
           OR (b.Status <> N'Cancelled' AND b.DueAmount <> (b.TotalAmount - b.PaidAmount))
    )
        THROW 50013, N'VALIDATION FAILED: Billing/Payment arithmetic invariant violated.', 1;

    -- Assert 5: LabOrder TotalAmount matches SUM(LabOrderItems.Price)
    IF EXISTS (
        SELECT 1
        FROM dbo.LabOrders lo
        CROSS APPLY (SELECT ISNULL(SUM(loi.Price), 0.00) AS ItemsTotal FROM dbo.LabOrderItems loi WHERE loi.LabOrderId = lo.LabOrderId) x
        WHERE lo.TotalAmount <> x.ItemsTotal
    )
        THROW 50014, N'VALIDATION FAILED: LabOrder TotalAmount does not match sum of LabOrderItems.', 1;

    -- Assert 6: PharmacyOrder TotalAmount matches SUM(PharmacyOrderItems.Subtotal)
    IF EXISTS (
        SELECT 1
        FROM dbo.PharmacyOrders po
        CROSS APPLY (SELECT ISNULL(SUM(poi.Subtotal), 0.00) AS ItemsTotal FROM dbo.PharmacyOrderItems poi WHERE poi.PharmacyOrderId = po.PharmacyOrderId) x
        WHERE po.TotalAmount <> x.ItemsTotal
    )
        THROW 50015, N'VALIDATION FAILED: PharmacyOrder TotalAmount does not match sum of PharmacyOrderItems.', 1;

    -- Assert 7: Active BedAllocations match Occupied Beds 1-to-1
    IF EXISTS (
        SELECT 1 FROM dbo.Beds b
        WHERE b.Status = N'Occupied'
          AND (SELECT COUNT(*) FROM dbo.BedAllocations ba WHERE ba.BedId = b.BedId AND ba.Status = N'Active') <> 1
    )
        THROW 50016, N'VALIDATION FAILED: Occupied Bed does not have exactly 1 Active BedAllocation.', 1;

    /* -------------------------------------------------------------------------
       19. CAPTURE POST-SEED COUNTS & OUTPUT SUMMARY
       ------------------------------------------------------------------------- */
    UPDATE rc
    SET rc.AfterCount = s.PostRows
    FROM @RowCounts rc
    INNER JOIN (
        SELECT t.name AS TableName, SUM(p.rows) AS PostRows
        FROM sys.tables t
        INNER JOIN sys.partitions p ON p.object_id = t.object_id AND p.index_id IN (0, 1)
        GROUP BY t.name
    ) s ON s.TableName = rc.TableName;

    SELECT
        TableName,
        BeforeCount AS ExistingRowsBefore,
        (AfterCount - BeforeCount) AS RowsInserted,
        AfterCount AS TotalRowsAfter
    FROM @RowCounts
    ORDER BY TableName;

    IF @CommitChanges = 1
    BEGIN
        COMMIT TRANSACTION;
        PRINT N'SUCCESS: All validations passed and transaction was COMMITTED.';
    END
    ELSE
    BEGIN
        ROLLBACK TRANSACTION;
        PRINT N'ROLLBACK TEST SUCCEEDED: All validations passed and transaction was ROLLED BACK cleanly (0 permanent changes).';
    END
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;

    DECLARE @ErrMsg NVARCHAR(4000) = ERROR_MESSAGE();
    DECLARE @ErrLine INT = ERROR_LINE();
    PRINT CONCAT(N'ERROR at line ', @ErrLine, N' (Transaction Rolled Back): ', @ErrMsg);
    THROW;
END CATCH;
GO
