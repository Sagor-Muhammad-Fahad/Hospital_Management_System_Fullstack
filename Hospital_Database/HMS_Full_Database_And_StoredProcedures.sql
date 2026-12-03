/* =====================================================================================
   HOSPITAL MANAGEMENT SYSTEM (HMS) — COMPLETE DATABASE + STORED PROCEDURES
   Database Name : HMS_BD
   Target Engine : Microsoft SQL Server 2019+
   Generated     : 2026-11-02
   Description   : All-in-one master script. Combines:
                     1. HMS_Database_Schema.sql  — All 36 tables + indexes + seed data
                     2. HMS_StoredProcedures.sql — All 34 stored procedures
   Usage         : Run this file in SSMS once to fully set up the HMS_BD database.
   ===================================================================================== */
/* =====================================================================================
   HOSPITAL MANAGEMENT SYSTEM (HMS) â€” COMPLETE DATABASE SCHEMA
   Database Name : HMS_BD
   Target Engine : Microsoft SQL Server 2019+
   ORM           : EF Core (ASP.NET Core Identity with integer keys)
   Generated     : 2026-11-02
   Usage         : Run this script in SSMS against the HMS_BD database.
   =====================================================================================

   TABLE CREATION ORDER (respects foreign key dependencies):
    1.  LabTests
    2.  MedicineCategories
    3.  Roles
    4.  Users
    5.  Medicines
    6.  RoleClaims
    7.  AuditLogs
    8.  Files
    9.  Notifications
   10.  Patients
   11.  RefreshTokens
   12.  UserClaims
   13.  UserLogins
   14.  UserRoles
   15.  UserTokens
   16.  MedicineStocks
   17.  Bills  â†’  BillItems, Payments
   18.  Departments (self-ref to Doctors resolved later)
   19.  Doctors
   20.  Rooms  â†’  Beds
   21.  DoctorSchedules
   22.  Appointments  â†’  AppointmentTokens
   23.  MedicalRecords  â†’  Diagnoses, Prescriptions  â†’  PrescriptionItems
   24.  LabOrders  â†’  LabOrderItems, LabResults
   25.  PharmacyOrders  â†’  PharmacyOrderItems
   26.  BedAllocations
   ===================================================================================== */

-- =====================================================================================
-- SECTION 0 â€“ CREATE DATABASE HMS_DB
-- =====================================================================================
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'HMS_DB')
BEGIN
    CREATE DATABASE HMS_DB;
END
GO

USE HMS_DB;
GO

-- =====================================================================================
-- SECTION 1 â€“ STANDALONE / ROOT TABLES
-- =====================================================================================

-- 1. LabTests
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'LabTests')
CREATE TABLE LabTests (
    LabTestId              INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    TestName               NVARCHAR(100)  NOT NULL,
    TestCode               NVARCHAR(20)   NOT NULL,
    Category               NVARCHAR(50)   NULL,
    SampleType             NVARCHAR(50)   NULL,
    Price                  DECIMAL(10,2)  NOT NULL,
    NormalRangeMin         DECIMAL(10,2)  NULL,
    NormalRangeMax         DECIMAL(10,2)  NULL,
    Unit                   NVARCHAR(20)   NULL,
    TurnaroundTimeHours    INT            NULL,
    IsActive               BIT            NOT NULL DEFAULT 1,
    IsDeleted              BIT            NOT NULL DEFAULT 0,
    DeletedAt              DATETIME2      NULL
);
GO

-- Unique index on TestCode
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_LabTests_TestCode')
    CREATE UNIQUE INDEX IX_LabTests_TestCode ON LabTests(TestCode);
GO

-- 2. MedicineCategories
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'MedicineCategories')
CREATE TABLE MedicineCategories (
    CategoryId    INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    CategoryName  NVARCHAR(100)  NOT NULL,
    Description   NVARCHAR(300)  NULL
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_MedicineCategories_CategoryName')
    CREATE UNIQUE INDEX IX_MedicineCategories_CategoryName ON MedicineCategories(CategoryName);
GO

-- 3. Roles  (ASP.NET Core Identity â€“ ApplicationRole)
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Roles')
CREATE TABLE Roles (
    Id               INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    Description      NVARCHAR(200)  NULL,
    CreatedAt        DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    Name             NVARCHAR(256)  NULL,
    NormalizedName   NVARCHAR(256)  NULL,
    ConcurrencyStamp NVARCHAR(MAX)  NULL
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'RoleNameIndex')
    CREATE UNIQUE INDEX RoleNameIndex ON Roles(NormalizedName)
    WHERE NormalizedName IS NOT NULL;
GO

-- 4. Users  (ASP.NET Core Identity â€“ ApplicationUser)
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Users')
CREATE TABLE Users (
    Id                   INT               NOT NULL IDENTITY(1,1) PRIMARY KEY,
    PreferredLanguage    NVARCHAR(5)       NOT NULL DEFAULT 'en',
    IsActive             BIT               NOT NULL DEFAULT 1,
    IsDeleted            BIT               NOT NULL DEFAULT 0,
    DeletedAt            DATETIME2         NULL,
    LastLoginAt          DATETIME2         NULL,
    CreatedAt            DATETIME2         NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt            DATETIME2         NULL,
    -- ASP.NET Identity columns
    UserName             NVARCHAR(50)      NOT NULL,
    NormalizedUserName   NVARCHAR(256)     NULL,
    Email                NVARCHAR(100)     NOT NULL,
    NormalizedEmail      NVARCHAR(256)     NULL,
    EmailConfirmed       BIT               NOT NULL DEFAULT 0,
    PasswordHash         NVARCHAR(MAX)     NULL,
    SecurityStamp        NVARCHAR(MAX)     NULL,
    ConcurrencyStamp     NVARCHAR(MAX)     NULL,
    PhoneNumber          NVARCHAR(11)      NOT NULL,
    PhoneNumberConfirmed BIT               NOT NULL DEFAULT 0,
    TwoFactorEnabled     BIT               NOT NULL DEFAULT 0,
    LockoutEnd           DATETIMEOFFSET    NULL,
    LockoutEnabled       BIT               NOT NULL DEFAULT 0,
    AccessFailedCount    INT               NOT NULL DEFAULT 0
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UserNameIndex')
    CREATE UNIQUE INDEX UserNameIndex ON Users(NormalizedUserName)
    WHERE NormalizedUserName IS NOT NULL;
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'EmailIndex')
    CREATE INDEX EmailIndex ON Users(NormalizedEmail);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Users_PhoneNumber')
    CREATE UNIQUE INDEX IX_Users_PhoneNumber ON Users(PhoneNumber);
GO

-- =====================================================================================
-- SECTION 2 â€“ IDENTITY SUPPORT TABLES
-- =====================================================================================

-- 5. RoleClaims
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'RoleClaims')
CREATE TABLE RoleClaims (
    Id          INT           NOT NULL IDENTITY(1,1) PRIMARY KEY,
    RoleId      INT           NOT NULL,
    ClaimType   NVARCHAR(MAX) NULL,
    ClaimValue  NVARCHAR(MAX) NULL,
    CONSTRAINT FK_RoleClaims_Roles_RoleId FOREIGN KEY (RoleId)
        REFERENCES Roles(Id) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_RoleClaims_RoleId')
    CREATE INDEX IX_RoleClaims_RoleId ON RoleClaims(RoleId);
GO

-- 6. UserClaims
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'UserClaims')
CREATE TABLE UserClaims (
    Id          INT           NOT NULL IDENTITY(1,1) PRIMARY KEY,
    UserId      INT           NOT NULL,
    ClaimType   NVARCHAR(MAX) NULL,
    ClaimValue  NVARCHAR(MAX) NULL,
    CONSTRAINT FK_UserClaims_Users_UserId FOREIGN KEY (UserId)
        REFERENCES Users(Id) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_UserClaims_UserId')
    CREATE INDEX IX_UserClaims_UserId ON UserClaims(UserId);
GO

-- 7. UserLogins
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'UserLogins')
CREATE TABLE UserLogins (
    LoginProvider       NVARCHAR(450) NOT NULL,
    ProviderKey         NVARCHAR(450) NOT NULL,
    ProviderDisplayName NVARCHAR(MAX) NULL,
    UserId              INT           NOT NULL,
    CONSTRAINT PK_UserLogins PRIMARY KEY (LoginProvider, ProviderKey),
    CONSTRAINT FK_UserLogins_Users_UserId FOREIGN KEY (UserId)
        REFERENCES Users(Id) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_UserLogins_UserId')
    CREATE INDEX IX_UserLogins_UserId ON UserLogins(UserId);
GO

-- 8. UserRoles
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'UserRoles')
CREATE TABLE UserRoles (
    UserId      INT       NOT NULL,
    RoleId      INT       NOT NULL,
    AssignedAt  DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_UserRoles PRIMARY KEY (UserId, RoleId),
    CONSTRAINT FK_UserRoles_Roles_RoleId FOREIGN KEY (RoleId)
        REFERENCES Roles(Id) ON DELETE CASCADE,
    CONSTRAINT FK_UserRoles_Users_UserId FOREIGN KEY (UserId)
        REFERENCES Users(Id) ON DELETE CASCADE
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_UserRoles_RoleId')
    CREATE INDEX IX_UserRoles_RoleId ON UserRoles(RoleId);
GO

-- 9. UserTokens
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'UserTokens')
CREATE TABLE UserTokens (
    UserId         INT           NOT NULL,
    LoginProvider  NVARCHAR(450) NOT NULL,
    Name           NVARCHAR(450) NOT NULL,
    Value          NVARCHAR(MAX) NULL,
    CONSTRAINT PK_UserTokens PRIMARY KEY (UserId, LoginProvider, Name),
    CONSTRAINT FK_UserTokens_Users_UserId FOREIGN KEY (UserId)
        REFERENCES Users(Id) ON DELETE NO ACTION
);
GO

-- 10. RefreshTokens
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'RefreshTokens')
CREATE TABLE RefreshTokens (
    RefreshTokenId   INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    UserId           INT            NOT NULL,
    Token            NVARCHAR(500)  NOT NULL,
    ExpiresAt        DATETIME2      NOT NULL,
    CreatedAt        DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    CreatedByIp      NVARCHAR(50)   NULL,
    RevokedAt        DATETIME2      NULL,
    RevokedByIp      NVARCHAR(50)   NULL,
    ReplacedByToken  NVARCHAR(500)  NULL,
    CONSTRAINT FK_RefreshTokens_Users_UserId FOREIGN KEY (UserId)
        REFERENCES Users(Id) ON DELETE CASCADE
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_RefreshTokens_Token')
    CREATE UNIQUE INDEX IX_RefreshTokens_Token ON RefreshTokens(Token);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_RefreshTokens_UserId')
    CREATE INDEX IX_RefreshTokens_UserId ON RefreshTokens(UserId);
GO

-- =====================================================================================
-- SECTION 3 â€“ AUDIT LOGS, FILES, NOTIFICATIONS
-- =====================================================================================

-- 11. AuditLogs
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'AuditLogs')
CREATE TABLE AuditLogs (
    AuditLogId   INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    UserId       INT            NULL,
    Action       NVARCHAR(100)  NOT NULL,
    EntityName   NVARCHAR(100)  NOT NULL,
    EntityId     NVARCHAR(50)   NULL,
    OldValues    NVARCHAR(MAX)  NULL,
    NewValues    NVARCHAR(MAX)  NULL,
    IPAddress    NVARCHAR(50)   NULL,
    UserAgent    NVARCHAR(300)  NULL,
    Timestamp    DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_AuditLogs_Users_UserId FOREIGN KEY (UserId)
        REFERENCES Users(Id) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AuditLogs_UserId')
    CREATE INDEX IX_AuditLogs_UserId ON AuditLogs(UserId);
GO

-- 12. Files
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Files')
CREATE TABLE Files (
    FileId            INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    FileName          NVARCHAR(255)  NOT NULL,
    FilePath          NVARCHAR(500)  NOT NULL,
    FileType          NVARCHAR(50)   NULL,
    FileSizeBytes     BIGINT         NULL,
    UploadedByUserId  INT            NULL,
    EntityType        NVARCHAR(50)   NULL,
    EntityId          INT            NULL,
    UploadedAt        DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Files_Users_UploadedByUserId FOREIGN KEY (UploadedByUserId)
        REFERENCES Users(Id) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Files_UploadedByUserId')
    CREATE INDEX IX_Files_UploadedByUserId ON Files(UploadedByUserId);
GO

-- 13. Notifications
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Notifications')
CREATE TABLE Notifications (
    NotificationId   INT             NOT NULL IDENTITY(1,1) PRIMARY KEY,
    UserId           INT             NOT NULL,
    Title            NVARCHAR(200)   NOT NULL,
    Message          NVARCHAR(1000)  NOT NULL,
    MessageBangla    NVARCHAR(1000)  NULL,
    Type             NVARCHAR(30)    NOT NULL,
    Channel          NVARCHAR(10)    NOT NULL DEFAULT 'InApp',
    IsRead           BIT             NOT NULL DEFAULT 0,
    SentAt           DATETIME2       NULL,
    ReferenceType    NVARCHAR(50)    NULL,
    ReferenceId      INT             NULL,
    CreatedAt        DATETIME2       NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Notifications_Users_UserId FOREIGN KEY (UserId)
        REFERENCES Users(Id) ON DELETE CASCADE
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Notifications_UserId')
    CREATE INDEX IX_Notifications_UserId ON Notifications(UserId);
GO

-- =====================================================================================
-- SECTION 4 â€“ PATIENTS
-- =====================================================================================

-- 14. Patients
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Patients')
CREATE TABLE Patients (
    PatientId                   INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    UserId                      INT            NULL,
    PatientCode                 NVARCHAR(20)   NOT NULL,
    FirstName                   NVARCHAR(100)  NOT NULL,
    LastName                    NVARCHAR(100)  NOT NULL,
    FirstNameBangla             NVARCHAR(100)  NULL,
    LastNameBangla              NVARCHAR(100)  NULL,
    DateOfBirth                 DATETIME2      NOT NULL,
    Gender                      NVARCHAR(10)   NOT NULL,
    BloodGroup                  NVARCHAR(5)    NULL,
    NIDNumber                   NVARCHAR(17)   NULL,
    BirthCertificateNumber      NVARCHAR(20)   NULL,
    Religion                    NVARCHAR(20)   NULL,
    MaritalStatus               NVARCHAR(20)   NULL,
    Occupation                  NVARCHAR(100)  NULL,
    PhoneNumber                 NVARCHAR(15)   NOT NULL,
    AlternatePhoneNumber        NVARCHAR(15)   NULL,
    Email                       NVARCHAR(100)  NULL,
    PresentDivision             NVARCHAR(30)   NOT NULL,
    PresentDistrict             NVARCHAR(30)   NOT NULL,
    PresentUpazila              NVARCHAR(30)   NOT NULL,
    PresentAddressLine          NVARCHAR(200)  NOT NULL,
    PermanentDivision           NVARCHAR(30)   NULL,
    PermanentDistrict           NVARCHAR(30)   NULL,
    PermanentUpazila            NVARCHAR(30)   NULL,
    PermanentAddressLine        NVARCHAR(200)  NULL,
    GuardianName                NVARCHAR(100)  NULL,
    GuardianRelation            NVARCHAR(30)   NULL,
    GuardianPhone               NVARCHAR(15)   NULL,
    EmergencyContactName        NVARCHAR(100)  NOT NULL,
    EmergencyContactRelation    NVARCHAR(30)   NOT NULL,
    EmergencyContactPhone       NVARCHAR(15)   NOT NULL,
    Allergies                   NVARCHAR(500)  NULL,
    ChronicConditions           NVARCHAR(500)  NULL,
    IsActive                    BIT            NOT NULL DEFAULT 1,
    IsDeleted                   BIT            NOT NULL DEFAULT 0,
    DeletedAt                   DATETIME2      NULL,
    RegisteredAt                DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Patients_Users_UserId FOREIGN KEY (UserId)
        REFERENCES Users(Id) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Patients_PatientCode')
    CREATE UNIQUE INDEX IX_Patients_PatientCode ON Patients(PatientCode);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Patients_NIDNumber')
    CREATE UNIQUE INDEX IX_Patients_NIDNumber ON Patients(NIDNumber)
    WHERE NIDNumber IS NOT NULL;
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Patients_UserId')
    CREATE UNIQUE INDEX IX_Patients_UserId ON Patients(UserId)
    WHERE UserId IS NOT NULL;
GO

-- =====================================================================================
-- SECTION 5 â€“ PHARMACY
-- =====================================================================================

-- 15. Medicines
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Medicines')
CREATE TABLE Medicines (
    MedicineId             INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    MedicineName           NVARCHAR(150)  NOT NULL,
    GenericName            NVARCHAR(150)  NULL,
    BrandName              NVARCHAR(150)  NULL,
    Manufacturer           NVARCHAR(100)  NULL,
    CategoryId             INT            NOT NULL,
    Strength               NVARCHAR(30)   NULL,
    Form                   NVARCHAR(30)   NULL,
    UnitPrice              DECIMAL(10,2)  NOT NULL DEFAULT 0,
    UnitsPerStrip          INT            NULL,
    RequiresPrescription   BIT            NOT NULL DEFAULT 0,
    DrugRegistrationNumber NVARCHAR(30)   NULL,
    IsActive               BIT            NOT NULL DEFAULT 1,
    IsDeleted              BIT            NOT NULL DEFAULT 0,
    DeletedAt              DATETIME2      NULL,
    CONSTRAINT FK_Medicines_MedicineCategories_CategoryId FOREIGN KEY (CategoryId)
        REFERENCES MedicineCategories(CategoryId) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Medicines_CategoryId')
    CREATE INDEX IX_Medicines_CategoryId ON Medicines(CategoryId);
GO

-- 16. MedicineStocks
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'MedicineStocks')
CREATE TABLE MedicineStocks (
    StockId         INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    MedicineId      INT            NOT NULL,
    BatchNumber     NVARCHAR(50)   NOT NULL,
    QuantityInStock INT            NOT NULL DEFAULT 0,
    PurchasePrice   DECIMAL(10,2)  NULL,
    ExpiryDate      DATETIME2      NOT NULL,
    ManufactureDate DATETIME2      NULL,
    SupplierName    NVARCHAR(100)  NULL,
    ReceivedDate    DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    ReorderLevel    INT            NOT NULL DEFAULT 10,
    CONSTRAINT FK_MedicineStocks_Medicines_MedicineId FOREIGN KEY (MedicineId)
        REFERENCES Medicines(MedicineId) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_MedicineStocks_MedicineId_BatchNumber')
    CREATE UNIQUE INDEX IX_MedicineStocks_MedicineId_BatchNumber
        ON MedicineStocks(MedicineId, BatchNumber);
GO

-- =====================================================================================
-- SECTION 6 â€“ DEPARTMENTS & DOCTORS  (circular FK resolved with ALTER TABLE)
-- =====================================================================================

-- 17. Departments (HeadDoctorId FK added after Doctors table)
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Departments')
CREATE TABLE Departments (
    DepartmentId    INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    DepartmentName  NVARCHAR(100)  NOT NULL,
    Description     NVARCHAR(300)  NULL,
    FloorNumber     NVARCHAR(10)   NULL,
    HeadDoctorId    INT            NULL,          -- FK added after Doctors
    IsActive        BIT            NOT NULL DEFAULT 1,
    IsDeleted       BIT            NOT NULL DEFAULT 0,
    DeletedAt       DATETIME2      NULL,
    CreatedAt       DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Departments_DepartmentName')
    CREATE UNIQUE INDEX IX_Departments_DepartmentName ON Departments(DepartmentName);
GO

-- 18. Doctors
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Doctors')
CREATE TABLE Doctors (
    DoctorId                  INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    UserId                    INT            NULL,
    DoctorCode                NVARCHAR(20)   NOT NULL,
    FirstName                 NVARCHAR(100)  NOT NULL,
    LastName                  NVARCHAR(100)  NOT NULL,
    FirstNameBangla           NVARCHAR(100)  NULL,
    LastNameBangla            NVARCHAR(100)  NULL,
    Gender                    NVARCHAR(10)   NOT NULL,
    BMDCRegistrationNumber    NVARCHAR(20)   NOT NULL,
    Designation               NVARCHAR(100)  NULL,
    Qualification             NVARCHAR(300)  NULL,
    DepartmentId              INT            NOT NULL,
    Specialization            NVARCHAR(200)  NULL,
    YearsOfExperience         INT            NULL,
    ConsultationFee           DECIMAL(10,2)  NOT NULL DEFAULT 0,
    FollowUpFee               DECIMAL(10,2)  NULL,
    PhoneNumber               NVARCHAR(15)   NULL,
    Email                     NVARCHAR(100)  NULL,
    JoiningDate               DATETIME2      NULL,
    IsAvailable               BIT            NOT NULL DEFAULT 1,
    Bio                       NVARCHAR(MAX)  NULL,
    ProfileImageUrl           NVARCHAR(500)  NULL,
    GovtHospitalAffiliation   NVARCHAR(200)  NULL,
    IsActive                  BIT            NOT NULL DEFAULT 1,
    IsDeleted                 BIT            NOT NULL DEFAULT 0,
    DeletedAt                 DATETIME2      NULL,
    CreatedAt                 DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Doctors_Users_UserId FOREIGN KEY (UserId)
        REFERENCES Users(Id) ON DELETE NO ACTION,
    CONSTRAINT FK_Doctors_Departments_DepartmentId FOREIGN KEY (DepartmentId)
        REFERENCES Departments(DepartmentId) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Doctors_DoctorCode')
    CREATE UNIQUE INDEX IX_Doctors_DoctorCode ON Doctors(DoctorCode);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Doctors_BMDCRegistrationNumber')
    CREATE UNIQUE INDEX IX_Doctors_BMDCRegistrationNumber ON Doctors(BMDCRegistrationNumber);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Doctors_UserId')
    CREATE UNIQUE INDEX IX_Doctors_UserId ON Doctors(UserId) WHERE UserId IS NOT NULL;
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Doctors_DepartmentId')
    CREATE INDEX IX_Doctors_DepartmentId ON Doctors(DepartmentId);
GO

-- Resolve circular FK: Departments.HeadDoctorId â†’ Doctors
IF NOT EXISTS (
    SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_Departments_Doctors_HeadDoctorId'
)
    ALTER TABLE Departments
    ADD CONSTRAINT FK_Departments_Doctors_HeadDoctorId
        FOREIGN KEY (HeadDoctorId) REFERENCES Doctors(DoctorId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Departments_HeadDoctorId')
    CREATE INDEX IX_Departments_HeadDoctorId ON Departments(HeadDoctorId);
GO

-- =====================================================================================
-- SECTION 7 â€“ ROOMS, BEDS, DOCTOR SCHEDULES
-- =====================================================================================

-- 19. Rooms
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Rooms')
CREATE TABLE Rooms (
    RoomId             INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    RoomNumber         NVARCHAR(20)   NOT NULL,
    RoomType           NVARCHAR(30)   NOT NULL,
    FloorNumber        NVARCHAR(10)   NULL,
    DepartmentId       INT            NULL,
    Capacity           INT            NOT NULL DEFAULT 1,
    DailyChargeAmount  DECIMAL(10,2)  NOT NULL DEFAULT 0,
    IsActive           BIT            NOT NULL DEFAULT 1,
    CONSTRAINT FK_Rooms_Departments_DepartmentId FOREIGN KEY (DepartmentId)
        REFERENCES Departments(DepartmentId) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Rooms_RoomNumber')
    CREATE UNIQUE INDEX IX_Rooms_RoomNumber ON Rooms(RoomNumber);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Rooms_DepartmentId')
    CREATE INDEX IX_Rooms_DepartmentId ON Rooms(DepartmentId);
GO

-- 20. Beds
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Beds')
CREATE TABLE Beds (
    BedId              INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    RoomId             INT            NOT NULL,
    BedNumber          NVARCHAR(10)   NOT NULL,
    BedType            NVARCHAR(30)   NULL,
    DailyChargeAmount  DECIMAL(10,2)  NOT NULL DEFAULT 0,
    Status             NVARCHAR(20)   NOT NULL DEFAULT 'Available',
    CONSTRAINT FK_Beds_Rooms_RoomId FOREIGN KEY (RoomId)
        REFERENCES Rooms(RoomId) ON DELETE CASCADE
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Beds_RoomId_BedNumber')
    CREATE UNIQUE INDEX IX_Beds_RoomId_BedNumber ON Beds(RoomId, BedNumber);
GO

-- 21. DoctorSchedules
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'DoctorSchedules')
CREATE TABLE DoctorSchedules (
    ScheduleId           INT           NOT NULL IDENTITY(1,1) PRIMARY KEY,
    DoctorId             INT           NOT NULL,
    DayOfWeek            NVARCHAR(15)  NOT NULL,
    StartTime            TIME(7)       NOT NULL,
    EndTime              TIME(7)       NOT NULL,
    RoomId               INT           NULL,
    MaxAppointments      INT           NOT NULL DEFAULT 20,
    SlotDurationMinutes  INT           NOT NULL DEFAULT 15,
    IsActive             BIT           NOT NULL DEFAULT 1,
    EffectiveFrom        DATETIME2     NULL,
    EffectiveTo          DATETIME2     NULL,
    CONSTRAINT FK_DoctorSchedules_Doctors_DoctorId FOREIGN KEY (DoctorId)
        REFERENCES Doctors(DoctorId) ON DELETE NO ACTION,
    CONSTRAINT FK_DoctorSchedules_Rooms_RoomId FOREIGN KEY (RoomId)
        REFERENCES Rooms(RoomId) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_DoctorSchedules_DoctorId')
    CREATE INDEX IX_DoctorSchedules_DoctorId ON DoctorSchedules(DoctorId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_DoctorSchedules_RoomId')
    CREATE INDEX IX_DoctorSchedules_RoomId ON DoctorSchedules(RoomId);
GO

-- =====================================================================================
-- SECTION 8 â€“ APPOINTMENTS
-- =====================================================================================

-- 22. Appointments
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Appointments')
CREATE TABLE Appointments (
    AppointmentId      INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    AppointmentCode    NVARCHAR(20)   NOT NULL,
    PatientId          INT            NOT NULL,
    DoctorId           INT            NOT NULL,
    DepartmentId       INT            NOT NULL,
    ScheduleId         INT            NULL,
    AppointmentDate    DATE           NOT NULL,
    AppointmentTime    TIME(7)        NOT NULL,
    Status             NVARCHAR(20)   NOT NULL DEFAULT 'Scheduled',
    AppointmentType    NVARCHAR(20)   NOT NULL DEFAULT 'New',
    ReasonForVisit     NVARCHAR(500)  NULL,
    ConsultationFee    DECIMAL(10,2)  NOT NULL DEFAULT 0,
    IsPaid             BIT            NOT NULL DEFAULT 0,
    BookedAt           DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    BookedByUserId     INT            NULL,
    CancelledReason    NVARCHAR(500)  NULL,
    Notes              NVARCHAR(500)  NULL,
    CONSTRAINT FK_Appointments_Patients_PatientId FOREIGN KEY (PatientId)
        REFERENCES Patients(PatientId) ON DELETE NO ACTION,
    CONSTRAINT FK_Appointments_Doctors_DoctorId FOREIGN KEY (DoctorId)
        REFERENCES Doctors(DoctorId) ON DELETE NO ACTION,
    CONSTRAINT FK_Appointments_Departments_DepartmentId FOREIGN KEY (DepartmentId)
        REFERENCES Departments(DepartmentId) ON DELETE NO ACTION,
    CONSTRAINT FK_Appointments_DoctorSchedules_ScheduleId FOREIGN KEY (ScheduleId)
        REFERENCES DoctorSchedules(ScheduleId) ON DELETE NO ACTION,
    CONSTRAINT FK_Appointments_Users_BookedByUserId FOREIGN KEY (BookedByUserId)
        REFERENCES Users(Id) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Appointments_AppointmentCode')
    CREATE UNIQUE INDEX IX_Appointments_AppointmentCode ON Appointments(AppointmentCode);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Appointments_PatientId')
    CREATE INDEX IX_Appointments_PatientId ON Appointments(PatientId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Appointments_DoctorId')
    CREATE INDEX IX_Appointments_DoctorId ON Appointments(DoctorId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Appointments_DepartmentId')
    CREATE INDEX IX_Appointments_DepartmentId ON Appointments(DepartmentId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Appointments_ScheduleId')
    CREATE INDEX IX_Appointments_ScheduleId ON Appointments(ScheduleId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Appointments_BookedByUserId')
    CREATE INDEX IX_Appointments_BookedByUserId ON Appointments(BookedByUserId);
GO

-- 23. AppointmentTokens
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'AppointmentTokens')
CREATE TABLE AppointmentTokens (
    TokenId        INT           NOT NULL IDENTITY(1,1) PRIMARY KEY,
    AppointmentId  INT           NOT NULL,
    DoctorId       INT           NOT NULL,
    TokenDate      DATE          NOT NULL,
    TokenNumber    INT           NOT NULL,
    Status         NVARCHAR(20)  NOT NULL DEFAULT 'Issued',
    IssuedAt       DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    CalledAt       DATETIME2     NULL,
    CONSTRAINT FK_AppointmentTokens_Appointments_AppointmentId FOREIGN KEY (AppointmentId)
        REFERENCES Appointments(AppointmentId) ON DELETE CASCADE,
    CONSTRAINT FK_AppointmentTokens_Doctors_DoctorId FOREIGN KEY (DoctorId)
        REFERENCES Doctors(DoctorId) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AppointmentTokens_AppointmentId')
    CREATE UNIQUE INDEX IX_AppointmentTokens_AppointmentId ON AppointmentTokens(AppointmentId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_AppointmentTokens_DoctorId_TokenDate_TokenNumber')
    CREATE UNIQUE INDEX IX_AppointmentTokens_DoctorId_TokenDate_TokenNumber
        ON AppointmentTokens(DoctorId, TokenDate, TokenNumber);
GO

-- =====================================================================================
-- SECTION 9 â€“ MEDICAL RECORDS, DIAGNOSES, PRESCRIPTIONS
-- =====================================================================================

-- 24. MedicalRecords
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'MedicalRecords')
CREATE TABLE MedicalRecords (
    RecordId                  INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    PatientId                 INT            NOT NULL,
    DoctorId                  INT            NOT NULL,
    AppointmentId             INT            NULL,
    VisitDate                 DATETIME2      NOT NULL,
    ChiefComplaint            NVARCHAR(500)  NULL,
    HistoryOfPresentIllness   NVARCHAR(MAX)  NULL,
    HeightCm                  DECIMAL(5,2)   NULL,
    WeightKg                  DECIMAL(5,2)   NULL,
    BloodPressure             NVARCHAR(20)   NULL,
    TemperatureCelsius        DECIMAL(4,1)   NULL,
    PulseRate                 INT            NULL,
    RespiratoryRate           INT            NULL,
    SpO2                      DECIMAL(4,1)   NULL,
    ClinicalNotes             NVARCHAR(MAX)  NULL,
    FollowUpDate              DATETIME2      NULL,
    CreatedAt                 DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_MedicalRecords_Patients_PatientId FOREIGN KEY (PatientId)
        REFERENCES Patients(PatientId) ON DELETE NO ACTION,
    CONSTRAINT FK_MedicalRecords_Doctors_DoctorId FOREIGN KEY (DoctorId)
        REFERENCES Doctors(DoctorId) ON DELETE NO ACTION,
    CONSTRAINT FK_MedicalRecords_Appointments_AppointmentId FOREIGN KEY (AppointmentId)
        REFERENCES Appointments(AppointmentId) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_MedicalRecords_PatientId')
    CREATE INDEX IX_MedicalRecords_PatientId ON MedicalRecords(PatientId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_MedicalRecords_DoctorId')
    CREATE INDEX IX_MedicalRecords_DoctorId ON MedicalRecords(DoctorId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_MedicalRecords_AppointmentId')
    CREATE INDEX IX_MedicalRecords_AppointmentId ON MedicalRecords(AppointmentId);
GO

-- 25. Diagnoses
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Diagnoses')
CREATE TABLE Diagnoses (
    DiagnosisId      INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    MedicalRecordId  INT            NOT NULL,
    DiagnosisName    NVARCHAR(200)  NOT NULL,
    ICD10Code        NVARCHAR(20)   NULL,
    DiagnosisType    NVARCHAR(30)   NULL,
    Notes            NVARCHAR(500)  NULL,
    DiagnosedAt      DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Diagnoses_MedicalRecords_MedicalRecordId FOREIGN KEY (MedicalRecordId)
        REFERENCES MedicalRecords(RecordId) ON DELETE CASCADE
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Diagnoses_MedicalRecordId')
    CREATE INDEX IX_Diagnoses_MedicalRecordId ON Diagnoses(MedicalRecordId);
GO

-- 26. Prescriptions
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Prescriptions')
CREATE TABLE Prescriptions (
    PrescriptionId    INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    PrescriptionCode  NVARCHAR(20)   NOT NULL,
    MedicalRecordId   INT            NOT NULL,
    PatientId         INT            NOT NULL,
    DoctorId          INT            NOT NULL,
    PrescriptionDate  DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    AdviceNotes       NVARCHAR(MAX)  NULL,
    FollowUpDate      DATETIME2      NULL,
    IsDispensed       BIT            NOT NULL DEFAULT 0,
    CreatedAt         DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Prescriptions_MedicalRecords_MedicalRecordId FOREIGN KEY (MedicalRecordId)
        REFERENCES MedicalRecords(RecordId) ON DELETE NO ACTION,
    CONSTRAINT FK_Prescriptions_Patients_PatientId FOREIGN KEY (PatientId)
        REFERENCES Patients(PatientId) ON DELETE NO ACTION,
    CONSTRAINT FK_Prescriptions_Doctors_DoctorId FOREIGN KEY (DoctorId)
        REFERENCES Doctors(DoctorId) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Prescriptions_PrescriptionCode')
    CREATE UNIQUE INDEX IX_Prescriptions_PrescriptionCode ON Prescriptions(PrescriptionCode);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Prescriptions_MedicalRecordId')
    CREATE INDEX IX_Prescriptions_MedicalRecordId ON Prescriptions(MedicalRecordId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Prescriptions_PatientId')
    CREATE INDEX IX_Prescriptions_PatientId ON Prescriptions(PatientId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Prescriptions_DoctorId')
    CREATE INDEX IX_Prescriptions_DoctorId ON Prescriptions(DoctorId);
GO

-- 27. PrescriptionItems
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'PrescriptionItems')
CREATE TABLE PrescriptionItems (
    PrescriptionItemId  INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    PrescriptionId      INT            NOT NULL,
    MedicineId          INT            NOT NULL,
    DosageInstruction   NVARCHAR(20)   NULL,
    Frequency           NVARCHAR(50)   NULL,
    Duration            NVARCHAR(50)   NULL,
    Quantity            INT            NULL,
    Instructions        NVARCHAR(200)  NULL,
    Route               NVARCHAR(30)   NULL,
    CONSTRAINT FK_PrescriptionItems_Prescriptions_PrescriptionId FOREIGN KEY (PrescriptionId)
        REFERENCES Prescriptions(PrescriptionId) ON DELETE CASCADE,
    CONSTRAINT FK_PrescriptionItems_Medicines_MedicineId FOREIGN KEY (MedicineId)
        REFERENCES Medicines(MedicineId) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PrescriptionItems_PrescriptionId')
    CREATE INDEX IX_PrescriptionItems_PrescriptionId ON PrescriptionItems(PrescriptionId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PrescriptionItems_MedicineId')
    CREATE INDEX IX_PrescriptionItems_MedicineId ON PrescriptionItems(MedicineId);
GO

-- =====================================================================================
-- SECTION 10 â€“ LAB ORDERS, ITEMS, RESULTS
-- =====================================================================================

-- 28. LabOrders
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'LabOrders')
CREATE TABLE LabOrders (
    LabOrderId               INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    LabOrderCode             NVARCHAR(20)   NOT NULL,
    PatientId                INT            NOT NULL,
    DoctorId                 INT            NOT NULL,
    MedicalRecordId          INT            NULL,
    OrderDate                DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    Status                   NVARCHAR(20)   NOT NULL DEFAULT 'Ordered',
    TotalAmount              DECIMAL(10,2)  NOT NULL DEFAULT 0,
    IsPaid                   BIT            NOT NULL DEFAULT 0,
    SampleCollectedAt        DATETIME2      NULL,
    SampleCollectedByUserId  INT            NULL,
    SampleCollectedBy        NVARCHAR(100)  NULL,
    CONSTRAINT FK_LabOrders_Patients_PatientId FOREIGN KEY (PatientId)
        REFERENCES Patients(PatientId) ON DELETE NO ACTION,
    CONSTRAINT FK_LabOrders_Doctors_DoctorId FOREIGN KEY (DoctorId)
        REFERENCES Doctors(DoctorId) ON DELETE NO ACTION,
    CONSTRAINT FK_LabOrders_MedicalRecords_MedicalRecordId FOREIGN KEY (MedicalRecordId)
        REFERENCES MedicalRecords(RecordId) ON DELETE NO ACTION,
    CONSTRAINT FK_LabOrders_Users_SampleCollectedByUserId FOREIGN KEY (SampleCollectedByUserId)
        REFERENCES Users(Id) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_LabOrders_LabOrderCode')
    CREATE UNIQUE INDEX IX_LabOrders_LabOrderCode ON LabOrders(LabOrderCode);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_LabOrders_PatientId')
    CREATE INDEX IX_LabOrders_PatientId ON LabOrders(PatientId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_LabOrders_DoctorId')
    CREATE INDEX IX_LabOrders_DoctorId ON LabOrders(DoctorId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_LabOrders_MedicalRecordId')
    CREATE INDEX IX_LabOrders_MedicalRecordId ON LabOrders(MedicalRecordId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_LabOrders_SampleCollectedByUserId')
    CREATE INDEX IX_LabOrders_SampleCollectedByUserId ON LabOrders(SampleCollectedByUserId);
GO

-- 29. LabOrderItems
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'LabOrderItems')
CREATE TABLE LabOrderItems (
    LabOrderItemId  INT           NOT NULL IDENTITY(1,1) PRIMARY KEY,
    LabOrderId      INT           NOT NULL,
    LabTestId       INT           NOT NULL,
    Price           DECIMAL(10,2) NOT NULL,
    Status          NVARCHAR(20)  NOT NULL DEFAULT 'Ordered',
    CreatedAt       DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_LabOrderItems_LabOrders_LabOrderId FOREIGN KEY (LabOrderId)
        REFERENCES LabOrders(LabOrderId) ON DELETE CASCADE,
    CONSTRAINT FK_LabOrderItems_LabTests_LabTestId FOREIGN KEY (LabTestId)
        REFERENCES LabTests(LabTestId) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_LabOrderItems_LabTestId')
    CREATE INDEX IX_LabOrderItems_LabTestId ON LabOrderItems(LabTestId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UQ_LabOrderItems')
    CREATE UNIQUE INDEX UQ_LabOrderItems ON LabOrderItems(LabOrderId, LabTestId);
GO

-- 30. LabResults
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'LabResults')
CREATE TABLE LabResults (
    LabResultId       INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    LabOrderId        INT            NOT NULL,
    LabTestId         INT            NOT NULL,
    ResultValue       NVARCHAR(100)  NULL,
    ResultNotes       NVARCHAR(500)  NULL,
    IsAbnormal        BIT            NOT NULL DEFAULT 0,
    VerifiedByUserId  INT            NULL,
    ResultDate        DATETIME2      NULL,
    Status            NVARCHAR(20)   NOT NULL DEFAULT 'Pending',
    CONSTRAINT FK_LabResults_LabOrders_LabOrderId FOREIGN KEY (LabOrderId)
        REFERENCES LabOrders(LabOrderId) ON DELETE CASCADE,
    CONSTRAINT FK_LabResults_LabTests_LabTestId FOREIGN KEY (LabTestId)
        REFERENCES LabTests(LabTestId) ON DELETE NO ACTION,
    CONSTRAINT FK_LabResults_Users_VerifiedByUserId FOREIGN KEY (VerifiedByUserId)
        REFERENCES Users(Id) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_LabResults_LabOrderId')
    CREATE INDEX IX_LabResults_LabOrderId ON LabResults(LabOrderId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_LabResults_LabTestId')
    CREATE INDEX IX_LabResults_LabTestId ON LabResults(LabTestId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_LabResults_VerifiedByUserId')
    CREATE INDEX IX_LabResults_VerifiedByUserId ON LabResults(VerifiedByUserId);
GO

-- =====================================================================================
-- SECTION 11 â€“ BILLING
-- =====================================================================================

-- 31. Bills
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Bills')
CREATE TABLE Bills (
    BillId            INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    BillCode          NVARCHAR(20)   NOT NULL,
    PatientId         INT            NOT NULL,
    BillDate          DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    BillType          NVARCHAR(20)   NOT NULL,
    SubTotal          DECIMAL(10,2)  NOT NULL DEFAULT 0,
    DiscountAmount    DECIMAL(10,2)  NOT NULL DEFAULT 0,
    DiscountReason    NVARCHAR(100)  NULL,
    VatAmount         DECIMAL(10,2)  NOT NULL DEFAULT 0,
    TotalAmount       DECIMAL(10,2)  NOT NULL DEFAULT 0,
    PaidAmount        DECIMAL(10,2)  NOT NULL DEFAULT 0,
    DueAmount         DECIMAL(10,2)  NOT NULL DEFAULT 0,
    Status            NVARCHAR(20)   NOT NULL DEFAULT 'Unpaid',
    CreatedByUserId   INT            NOT NULL,
    CreatedAt         DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Bills_Patients_PatientId FOREIGN KEY (PatientId)
        REFERENCES Patients(PatientId) ON DELETE NO ACTION,
    CONSTRAINT FK_Bills_Users_CreatedByUserId FOREIGN KEY (CreatedByUserId)
        REFERENCES Users(Id) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Bills_BillCode')
    CREATE UNIQUE INDEX IX_Bills_BillCode ON Bills(BillCode);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Bills_PatientId')
    CREATE INDEX IX_Bills_PatientId ON Bills(PatientId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Bills_CreatedByUserId')
    CREATE INDEX IX_Bills_CreatedByUserId ON Bills(CreatedByUserId);
GO

-- 32. BillItems
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'BillItems')
CREATE TABLE BillItems (
    BillItemId       INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    BillId           INT            NOT NULL,
    ItemDescription  NVARCHAR(200)  NOT NULL,
    ItemType         NVARCHAR(20)   NOT NULL,
    ReferenceId      INT            NULL,
    Quantity         INT            NOT NULL DEFAULT 1,
    UnitPrice        DECIMAL(10,2)  NOT NULL DEFAULT 0,
    Amount           DECIMAL(10,2)  NOT NULL DEFAULT 0,
    CONSTRAINT FK_BillItems_Bills_BillId FOREIGN KEY (BillId)
        REFERENCES Bills(BillId) ON DELETE CASCADE
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_BillItems_BillId')
    CREATE INDEX IX_BillItems_BillId ON BillItems(BillId);
GO

-- 33. Payments
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Payments')
CREATE TABLE Payments (
    PaymentId             INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    PaymentCode           NVARCHAR(20)   NOT NULL,
    BillId                INT            NOT NULL,
    PaymentDate           DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    Amount                DECIMAL(10,2)  NOT NULL,
    PaymentMethod         NVARCHAR(30)   NOT NULL,
    TransactionReference  NVARCHAR(100)  NULL,
    MFSAccountNumber      NVARCHAR(20)   NULL,
    Status                NVARCHAR(20)   NOT NULL DEFAULT 'Success',
    ReceivedByUserId      INT            NULL,
    Notes                 NVARCHAR(300)  NULL,
    CONSTRAINT FK_Payments_Bills_BillId FOREIGN KEY (BillId)
        REFERENCES Bills(BillId) ON DELETE NO ACTION,
    CONSTRAINT FK_Payments_Users_ReceivedByUserId FOREIGN KEY (ReceivedByUserId)
        REFERENCES Users(Id) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_PaymentCode')
    CREATE UNIQUE INDEX IX_Payments_PaymentCode ON Payments(PaymentCode);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_BillId')
    CREATE INDEX IX_Payments_BillId ON Payments(BillId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_ReceivedByUserId')
    CREATE INDEX IX_Payments_ReceivedByUserId ON Payments(ReceivedByUserId);
GO

-- =====================================================================================
-- SECTION 12 â€“ PHARMACY ORDERS
-- =====================================================================================

-- 34. PharmacyOrders
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'PharmacyOrders')
CREATE TABLE PharmacyOrders (
    PharmacyOrderId    INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    OrderCode          NVARCHAR(20)   NOT NULL,
    PatientId          INT            NULL,
    PrescriptionId     INT            NULL,
    OrderDate          DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    TotalAmount        DECIMAL(10,2)  NOT NULL DEFAULT 0,
    DiscountAmount     DECIMAL(10,2)  NOT NULL DEFAULT 0,
    PaidAmount         DECIMAL(10,2)  NOT NULL DEFAULT 0,
    Status             NVARCHAR(20)   NOT NULL DEFAULT 'Pending',
    ProcessedByUserId  INT            NULL,
    CreatedAt          DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_PharmacyOrders_Patients_PatientId FOREIGN KEY (PatientId)
        REFERENCES Patients(PatientId) ON DELETE NO ACTION,
    CONSTRAINT FK_PharmacyOrders_Prescriptions_PrescriptionId FOREIGN KEY (PrescriptionId)
        REFERENCES Prescriptions(PrescriptionId) ON DELETE NO ACTION,
    CONSTRAINT FK_PharmacyOrders_Users_ProcessedByUserId FOREIGN KEY (ProcessedByUserId)
        REFERENCES Users(Id) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PharmacyOrders_OrderCode')
    CREATE UNIQUE INDEX IX_PharmacyOrders_OrderCode ON PharmacyOrders(OrderCode);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PharmacyOrders_PatientId')
    CREATE INDEX IX_PharmacyOrders_PatientId ON PharmacyOrders(PatientId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PharmacyOrders_PrescriptionId')
    CREATE INDEX IX_PharmacyOrders_PrescriptionId ON PharmacyOrders(PrescriptionId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PharmacyOrders_ProcessedByUserId')
    CREATE INDEX IX_PharmacyOrders_ProcessedByUserId ON PharmacyOrders(ProcessedByUserId);
GO

-- 35. PharmacyOrderItems
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'PharmacyOrderItems')
CREATE TABLE PharmacyOrderItems (
    OrderItemId      INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    PharmacyOrderId  INT            NOT NULL,
    MedicineId       INT            NOT NULL,
    StockId          INT            NULL,
    Quantity         INT            NOT NULL DEFAULT 1,
    UnitPrice        DECIMAL(10,2)  NOT NULL DEFAULT 0,
    Subtotal         DECIMAL(10,2)  NOT NULL DEFAULT 0,
    CONSTRAINT FK_PharmacyOrderItems_PharmacyOrders_PharmacyOrderId FOREIGN KEY (PharmacyOrderId)
        REFERENCES PharmacyOrders(PharmacyOrderId) ON DELETE CASCADE,
    CONSTRAINT FK_PharmacyOrderItems_Medicines_MedicineId FOREIGN KEY (MedicineId)
        REFERENCES Medicines(MedicineId) ON DELETE NO ACTION,
    CONSTRAINT FK_PharmacyOrderItems_MedicineStocks_StockId FOREIGN KEY (StockId)
        REFERENCES MedicineStocks(StockId) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PharmacyOrderItems_PharmacyOrderId')
    CREATE INDEX IX_PharmacyOrderItems_PharmacyOrderId ON PharmacyOrderItems(PharmacyOrderId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PharmacyOrderItems_MedicineId')
    CREATE INDEX IX_PharmacyOrderItems_MedicineId ON PharmacyOrderItems(MedicineId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PharmacyOrderItems_StockId')
    CREATE INDEX IX_PharmacyOrderItems_StockId ON PharmacyOrderItems(StockId);
GO

-- =====================================================================================
-- SECTION 13 â€“ BED ALLOCATIONS
-- =====================================================================================

-- 36. BedAllocations
IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'BedAllocations')
CREATE TABLE BedAllocations (
    AllocationId             INT            NOT NULL IDENTITY(1,1) PRIMARY KEY,
    BedId                    INT            NOT NULL,
    PatientId                INT            NOT NULL,
    AdmittedByDoctorId       INT            NULL,
    AdmissionDate            DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    ExpectedDischargeDate    DATETIME2      NULL,
    ActualDischargeDate      DATETIME2      NULL,
    AdmissionReason          NVARCHAR(500)  NULL,
    DischargeNotes           NVARCHAR(500)  NULL,
    Status                   NVARCHAR(20)   NOT NULL DEFAULT 'Active',
    CONSTRAINT FK_BedAllocations_Beds_BedId FOREIGN KEY (BedId)
        REFERENCES Beds(BedId) ON DELETE NO ACTION,
    CONSTRAINT FK_BedAllocations_Patients_PatientId FOREIGN KEY (PatientId)
        REFERENCES Patients(PatientId) ON DELETE NO ACTION,
    CONSTRAINT FK_BedAllocations_Doctors_AdmittedByDoctorId FOREIGN KEY (AdmittedByDoctorId)
        REFERENCES Doctors(DoctorId) ON DELETE NO ACTION
);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_BedAllocations_BedId')
    CREATE INDEX IX_BedAllocations_BedId ON BedAllocations(BedId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_BedAllocations_PatientId')
    CREATE INDEX IX_BedAllocations_PatientId ON BedAllocations(PatientId);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_BedAllocations_AdmittedByDoctorId')
    CREATE INDEX IX_BedAllocations_AdmittedByDoctorId ON BedAllocations(AdmittedByDoctorId);
GO

-- =====================================================================================
-- SECTION 14 â€“ SEED DATA
-- =====================================================================================

-- Roles seed (9 application roles)
IF NOT EXISTS (SELECT 1 FROM Roles WHERE NormalizedName = 'ADMIN')
INSERT INTO Roles (Name, NormalizedName, Description, CreatedAt, ConcurrencyStamp) VALUES
    ('Admin',           'ADMIN',           'System administrator with full access',          SYSUTCDATETIME(), NEWID()),
    ('Doctor',          'DOCTOR',          'Licensed medical doctor',                        SYSUTCDATETIME(), NEWID()),
    ('Patient',         'PATIENT',         'Registered patient',                             SYSUTCDATETIME(), NEWID()),
    ('User',            'USER',            'General registered user (visitor / attendant)',  SYSUTCDATETIME(), NEWID()),
    ('Receptionist',    'RECEPTIONIST',    'Front desk / reception staff',                   SYSUTCDATETIME(), NEWID()),
    ('Pharmacist',      'PHARMACIST',      'Pharmacy staff member',                          SYSUTCDATETIME(), NEWID()),
    ('LabTechnician',   'LABTECHNICIAN',   'Laboratory technician',                          SYSUTCDATETIME(), NEWID()),
    ('Nurse',           'NURSE',           'Nursing staff member',                           SYSUTCDATETIME(), NEWID()),
    ('Accountant',      'ACCOUNTANT',      'Finance and billing staff',                      SYSUTCDATETIME(), NEWID());
GO

PRINT 'HMS_BD Database Schema created / verified successfully.';
PRINT 'Total tables: 36  |  Roles seeded: 9';
GO


/* =====================================================================================
   ██████████████████████████████████████████████████████████████████████████████████
   PART 2 — STORED PROCEDURES
   ██████████████████████████████████████████████████████████████████████████████████
   ===================================================================================== */
/* =====================================================================================
   HOSPITAL MANAGEMENT SYSTEM (HMS) â€” STORED PROCEDURES
   Database Name : HMS_BD
   Target Engine : Microsoft SQL Server 2019+
   Total SPs     : 34
   Generated     : 2026-11-02
   Usage         : Run this script in SSMS after the schema script.
                   All procedures use CREATE OR ALTER â€” safe to re-run.
   =====================================================================================

   SP CATALOGUE
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   DEPARTMENTS  (6): sp_GetAllDepartments, sp_GetDepartmentById,
                     sp_GetDepartmentWithDoctors, sp_CreateDepartment,
                     sp_UpdateDepartment, sp_DeleteDepartment

   DOCTORS      (6): sp_GetAllDoctors, sp_GetDoctorById, sp_SearchDoctors,
                     sp_GetDoctorsByDepartment, sp_GetAvailableDoctors,
                     sp_GetDoctorSchedules

   PATIENTS     (4): sp_GetAllPatients, sp_GetPatientById,
                     sp_SearchPatients, sp_GetRecentPatients

   APPOINTMENTS (6): sp_GetAllAppointments, sp_GetAppointmentById,
                     sp_GetTodaysAppointments, sp_GetAppointmentsByDoctor,
                     sp_GetAppointmentsByPatient, sp_GetNextTokenNumber

   MEDICAL REC. (3): sp_GetMedicalRecordById, sp_GetMedicalRecordsByPatient,
                     sp_GetPrescriptionWithItems

   PHARMACY     (5): sp_GetAllMedicines, sp_SearchMedicines,
                     sp_GetLowStockItems, sp_GetExpiringStock,
                     sp_GetPharmacyOrderWithItems

   LABORATORY   (3): sp_GetAllLabTests, sp_GetLabOrderWithResults,
                     sp_GetPendingLabOrders

   BILLING      (3): sp_GetBillingDashboard, sp_GetBillDetails, sp_GetUnpaidBills

   WARD / BEDS  (3): sp_GetAllRooms, sp_GetAvailableBeds, sp_GetActiveAllocations

   NOTIFICATIONS(2): sp_GetUserNotifications, sp_MarkNotificationsRead

   AUDIT LOGS   (1): sp_GetAuditLogs
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
*/

USE HMS_DB;
GO

-- =====================================================================================
--  DEPARTMENT STORED PROCEDURES
-- =====================================================================================

CREATE OR ALTER PROCEDURE sp_GetAllDepartments
AS
BEGIN
    SET NOCOUNT ON;
    SELECT d.DepartmentId, d.DepartmentName, d.Description, d.FloorNumber,
           d.HeadDoctorId,
           CONCAT(hd.FirstName, ' ', hd.LastName) AS HeadDoctorName,
           (SELECT COUNT(1) FROM Doctors doc WHERE doc.DepartmentId = d.DepartmentId AND doc.IsDeleted = 0) AS DoctorCount,
           d.IsActive, d.IsDeleted, d.DeletedAt, d.CreatedAt
    FROM Departments d
    LEFT JOIN Doctors hd ON d.HeadDoctorId = hd.DoctorId AND hd.IsDeleted = 0

    WHERE IsDeleted = 0
    ORDER BY DepartmentName;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetDepartmentById
    @DepartmentId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT d.DepartmentId, d.DepartmentName, d.Description, d.FloorNumber,
           d.HeadDoctorId,
           CONCAT(hd.FirstName, ' ', hd.LastName) AS HeadDoctorName,
           (SELECT COUNT(1) FROM Doctors doc WHERE doc.DepartmentId = d.DepartmentId AND doc.IsDeleted = 0) AS DoctorCount,
           d.IsActive, d.IsDeleted, d.DeletedAt, d.CreatedAt
    FROM Departments d
    LEFT JOIN Doctors hd ON d.HeadDoctorId = hd.DoctorId AND hd.IsDeleted = 0

    WHERE DepartmentId = @DepartmentId AND IsDeleted = 0;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- Returns 2 result sets: (1) Department row  (2) Doctors in that department
-- Includes ProfileImageUrl and GovtHospitalAffiliation for doctor cards.

CREATE OR ALTER PROCEDURE sp_GetDepartmentWithDoctors
    @DepartmentId INT
AS
BEGIN
    SET NOCOUNT ON;

    -- Result set 1: Department info
    SELECT d.DepartmentId, d.DepartmentName, d.Description, d.FloorNumber,
           d.HeadDoctorId, d.IsActive, d.CreatedAt
    FROM Departments d
    WHERE d.DepartmentId = @DepartmentId AND d.IsDeleted = 0;

    -- Result set 2: Doctors in this department
    SELECT DoctorId, DoctorCode, FirstName, LastName, FirstNameBangla, LastNameBangla,
           Gender, Designation, Qualification, Specialization,
           ConsultationFee, FollowUpFee,
           PhoneNumber, IsAvailable, IsActive,
           ProfileImageUrl, GovtHospitalAffiliation
    FROM Doctors
    WHERE DepartmentId = @DepartmentId AND IsDeleted = 0
    ORDER BY FirstName, LastName;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_CreateDepartment
    @DepartmentName NVARCHAR(100),
    @Description    NVARCHAR(300) = NULL,
    @FloorNumber    NVARCHAR(10)  = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO Departments (DepartmentName, Description, FloorNumber, IsActive, IsDeleted, CreatedAt)
    VALUES (@DepartmentName, @Description, @FloorNumber, 1, 0, SYSUTCDATETIME());
    SELECT SCOPE_IDENTITY() AS DepartmentId;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_UpdateDepartment
    @DepartmentId   INT,
    @DepartmentName NVARCHAR(100),
    @Description    NVARCHAR(300) = NULL,
    @FloorNumber    NVARCHAR(10)  = NULL,
    @HeadDoctorId   INT           = NULL,
    @IsActive       BIT           = 1
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Departments
    SET DepartmentName = @DepartmentName,
        Description    = @Description,
        FloorNumber    = @FloorNumber,
        HeadDoctorId   = @HeadDoctorId,
        IsActive       = @IsActive
    WHERE DepartmentId = @DepartmentId AND IsDeleted = 0;
    SELECT @@ROWCOUNT AS RowsAffected;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_DeleteDepartment
    @DepartmentId INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Departments
    SET IsDeleted = 1, DeletedAt = SYSUTCDATETIME(), IsActive = 0
    WHERE DepartmentId = @DepartmentId AND IsDeleted = 0;
    SELECT @@ROWCOUNT AS RowsAffected;
END
GO

-- =====================================================================================
--  DOCTOR STORED PROCEDURES
-- =====================================================================================
-- NOTE: All doctor SPs now include ProfileImageUrl and GovtHospitalAffiliation
--       to match the EF Core Doctors entity.

CREATE OR ALTER PROCEDURE sp_GetAllDoctors
AS
BEGIN
    SET NOCOUNT ON;
    SELECT d.DoctorId, d.UserId, u.UserName, u.Email AS UserEmail, d.DoctorCode, d.FirstName, d.LastName,
           d.FirstNameBangla, d.LastNameBangla, d.Gender,
           d.BMDCRegistrationNumber, d.Designation, d.Qualification,
           d.DepartmentId, dep.DepartmentName,
           d.Specialization, d.YearsOfExperience,
           d.ConsultationFee, d.FollowUpFee,
           d.PhoneNumber, d.Email, d.JoiningDate,
           d.IsAvailable, d.Bio,
           d.ProfileImageUrl, d.GovtHospitalAffiliation,
           d.IsActive, d.CreatedAt
    FROM Doctors d
    INNER JOIN Departments dep ON d.DepartmentId = dep.DepartmentId
    LEFT JOIN Users u ON d.UserId = u.Id
    WHERE d.IsDeleted = 0
    ORDER BY d.FirstName, d.LastName;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetDoctorById
    @DoctorId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT d.DoctorId, d.UserId, u.UserName, u.Email AS UserEmail, d.DoctorCode, d.FirstName, d.LastName,
           d.FirstNameBangla, d.LastNameBangla, d.Gender,
           d.BMDCRegistrationNumber, d.Designation, d.Qualification,
           d.DepartmentId, dep.DepartmentName,
           d.Specialization, d.YearsOfExperience,
           d.ConsultationFee, d.FollowUpFee,
           d.PhoneNumber, d.Email, d.JoiningDate,
           d.IsAvailable, d.Bio,
           d.ProfileImageUrl, d.GovtHospitalAffiliation,
           d.IsActive, d.CreatedAt
    FROM Doctors d
    INNER JOIN Departments dep ON d.DepartmentId = dep.DepartmentId
    LEFT JOIN Users u ON d.UserId = u.Id
    WHERE d.DoctorId = @DoctorId AND d.IsDeleted = 0;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_SearchDoctors
    @SearchTerm NVARCHAR(100)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT d.DoctorId, d.DoctorCode, d.FirstName, d.LastName,
           d.FirstNameBangla, d.LastNameBangla, d.Gender,
           d.Designation, d.Qualification, d.Specialization,
           d.DepartmentId, dep.DepartmentName,
           d.ConsultationFee, d.FollowUpFee,
           d.PhoneNumber, d.IsAvailable, d.IsActive,
           d.ProfileImageUrl, d.GovtHospitalAffiliation
    FROM Doctors d
    INNER JOIN Departments dep ON d.DepartmentId = dep.DepartmentId
    LEFT JOIN Users u ON d.UserId = u.Id
    WHERE d.IsDeleted = 0
      AND (d.FirstName     LIKE '%' + @SearchTerm + '%'
        OR d.LastName      LIKE '%' + @SearchTerm + '%'
        OR d.DoctorCode    LIKE '%' + @SearchTerm + '%'
        OR d.Specialization LIKE '%' + @SearchTerm + '%'
        OR dep.DepartmentName LIKE '%' + @SearchTerm + '%')
    ORDER BY d.FirstName, d.LastName;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetDoctorsByDepartment
    @DepartmentId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT DoctorId, DoctorCode, FirstName, LastName,
           FirstNameBangla, LastNameBangla, Gender,
           Designation, Qualification, Specialization,
           ConsultationFee, FollowUpFee,
           PhoneNumber, IsAvailable, IsActive,
           ProfileImageUrl, GovtHospitalAffiliation
    FROM Doctors
    WHERE DepartmentId = @DepartmentId AND IsDeleted = 0
    ORDER BY FirstName, LastName;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetAvailableDoctors
AS
BEGIN
    SET NOCOUNT ON;
    SELECT d.DoctorId, d.DoctorCode, d.FirstName, d.LastName,
           d.FirstNameBangla, d.LastNameBangla, d.Gender,
           d.Designation, d.Qualification, d.Specialization,
           d.DepartmentId, dep.DepartmentName,
           d.ConsultationFee, d.FollowUpFee,
           d.PhoneNumber, d.IsAvailable,
           d.ProfileImageUrl, d.GovtHospitalAffiliation
    FROM Doctors d
    INNER JOIN Departments dep ON d.DepartmentId = dep.DepartmentId
    LEFT JOIN Users u ON d.UserId = u.Id
    WHERE d.IsAvailable = 1 AND d.IsActive = 1 AND d.IsDeleted = 0
    ORDER BY d.FirstName, d.LastName;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetDoctorSchedules
    @DoctorId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ds.ScheduleId, ds.DoctorId, ds.DayOfWeek,
           ds.StartTime, ds.EndTime,
           ds.RoomId, r.RoomNumber,
           ds.MaxAppointments, ds.SlotDurationMinutes,
           ds.IsActive, ds.EffectiveFrom, ds.EffectiveTo
    FROM DoctorSchedules ds
    LEFT JOIN Rooms r ON ds.RoomId = r.RoomId
    WHERE ds.DoctorId = @DoctorId AND ds.IsActive = 1
    ORDER BY ds.DayOfWeek, ds.StartTime;
END
GO

-- =====================================================================================
--  PATIENT STORED PROCEDURES
-- =====================================================================================

CREATE OR ALTER PROCEDURE sp_GetAllPatients
AS
BEGIN
    SET NOCOUNT ON;
    SELECT PatientId, UserId, PatientCode,
           FirstName, LastName, FirstNameBangla, LastNameBangla,
           DateOfBirth, Gender, BloodGroup, NIDNumber,
           PhoneNumber, Email,
           PresentDivision, PresentDistrict, PresentUpazila, PresentAddressLine,
           IsActive, RegisteredAt
    FROM Patients
    WHERE IsDeleted = 0
    ORDER BY RegisteredAt DESC;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetPatientById
    @PatientId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT PatientId, UserId, PatientCode,
           FirstName, LastName, FirstNameBangla, LastNameBangla,
           DateOfBirth, Gender, BloodGroup,
           NIDNumber, BirthCertificateNumber,
           Religion, MaritalStatus, Occupation,
           PhoneNumber, AlternatePhoneNumber, Email,
           PresentDivision, PresentDistrict, PresentUpazila, PresentAddressLine,
           PermanentDivision, PermanentDistrict, PermanentUpazila, PermanentAddressLine,
           GuardianName, GuardianRelation, GuardianPhone,
           EmergencyContactName, EmergencyContactRelation, EmergencyContactPhone,
           Allergies, ChronicConditions, IsActive, RegisteredAt
    FROM Patients
    WHERE PatientId = @PatientId AND IsDeleted = 0;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_SearchPatients
    @SearchTerm NVARCHAR(100)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT PatientId, PatientCode, FirstName, LastName,
           Gender, DateOfBirth, PhoneNumber, Email,
           PresentDistrict, IsActive, RegisteredAt
    FROM Patients
    WHERE IsDeleted = 0
      AND (FirstName   LIKE '%' + @SearchTerm + '%'
        OR LastName    LIKE '%' + @SearchTerm + '%'
        OR PatientCode LIKE '%' + @SearchTerm + '%'
        OR PhoneNumber LIKE '%' + @SearchTerm + '%'
        OR NIDNumber   LIKE '%' + @SearchTerm + '%')
    ORDER BY FirstName, LastName;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetRecentPatients
    @Count INT = 20
AS
BEGIN
    SET NOCOUNT ON;
    SELECT TOP(@Count)
           PatientId, PatientCode, FirstName, LastName,
           Gender, DateOfBirth, PhoneNumber, IsActive, RegisteredAt
    FROM Patients
    WHERE IsDeleted = 0
    ORDER BY RegisteredAt DESC;
END
GO

-- =====================================================================================
--  APPOINTMENT STORED PROCEDURES
-- =====================================================================================

CREATE OR ALTER PROCEDURE sp_GetAllAppointments
AS
BEGIN
    SET NOCOUNT ON;
    SELECT a.AppointmentId, a.AppointmentCode,
           a.PatientId,
           p.FirstName + ' ' + p.LastName AS PatientName,
           p.PatientCode, p.PhoneNumber AS PatientPhone,
           a.DoctorId,
           d.FirstName + ' ' + d.LastName AS DoctorName, d.DoctorCode,
           a.DepartmentId, dep.DepartmentName,
           a.AppointmentDate, a.AppointmentTime,
           a.Status, a.AppointmentType,
           a.ReasonForVisit, a.ConsultationFee,
           a.IsPaid, a.BookedAt, a.Notes
    FROM Appointments a
    INNER JOIN Patients p    ON a.PatientId    = p.PatientId
    INNER JOIN Doctors d     ON a.DoctorId     = d.DoctorId
    INNER JOIN Departments dep ON a.DepartmentId = dep.DepartmentId
    ORDER BY a.AppointmentDate DESC, a.AppointmentTime DESC;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetAppointmentById
    @AppointmentId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT a.AppointmentId, a.AppointmentCode,
           a.PatientId,
           p.FirstName + ' ' + p.LastName AS PatientName,
           p.PatientCode, p.PhoneNumber AS PatientPhone,
           a.DoctorId,
           d.FirstName + ' ' + d.LastName AS DoctorName, d.DoctorCode,
           a.DepartmentId, dep.DepartmentName,
           a.ScheduleId, a.AppointmentDate, a.AppointmentTime,
           a.Status, a.AppointmentType, a.ReasonForVisit,
           a.ConsultationFee, a.IsPaid, a.BookedAt, a.BookedByUserId,
           a.CancelledReason, a.Notes,
           t.TokenId, t.TokenNumber, t.TokenDate,
           t.Status AS TokenStatus, t.IssuedAt, t.CalledAt
    FROM Appointments a
    INNER JOIN Patients p    ON a.PatientId    = p.PatientId
    INNER JOIN Doctors d     ON a.DoctorId     = d.DoctorId
    INNER JOIN Departments dep ON a.DepartmentId = dep.DepartmentId
    LEFT JOIN  AppointmentTokens t ON a.AppointmentId = t.AppointmentId
    WHERE a.AppointmentId = @AppointmentId;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetTodaysAppointments
AS
BEGIN
    SET NOCOUNT ON;
    SELECT a.AppointmentId, a.AppointmentCode,
           a.PatientId,
           p.FirstName + ' ' + p.LastName AS PatientName, p.PatientCode,
           a.DoctorId,
           d.FirstName + ' ' + d.LastName AS DoctorName,
           dep.DepartmentName, a.AppointmentTime,
           a.Status, a.AppointmentType, a.ConsultationFee, a.IsPaid,
           t.TokenNumber, t.Status AS TokenStatus
    FROM Appointments a
    INNER JOIN Patients p    ON a.PatientId    = p.PatientId
    INNER JOIN Doctors d     ON a.DoctorId     = d.DoctorId
    INNER JOIN Departments dep ON a.DepartmentId = dep.DepartmentId
    LEFT JOIN  AppointmentTokens t ON a.AppointmentId = t.AppointmentId
    WHERE a.AppointmentDate = CAST(GETDATE() AS DATE)
    ORDER BY a.AppointmentTime;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetAppointmentsByDoctor
    @DoctorId INT,
    @Date     DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT a.AppointmentId, a.AppointmentCode,
           a.PatientId,
           p.FirstName + ' ' + p.LastName AS PatientName,
           p.PatientCode, p.PhoneNumber AS PatientPhone,
           a.DoctorId,
           d.FirstName + ' ' + d.LastName AS DoctorName, d.DoctorCode,
           a.DepartmentId, dep.DepartmentName,
           a.AppointmentDate, a.AppointmentTime,
           a.Status, a.AppointmentType,
           a.ReasonForVisit, a.ConsultationFee,
           a.IsPaid, a.BookedAt, a.Notes,
           t.TokenNumber, t.Status AS TokenStatus
    FROM Appointments a
    INNER JOIN Patients p      ON a.PatientId    = p.PatientId
    INNER JOIN Doctors d       ON a.DoctorId     = d.DoctorId
    INNER JOIN Departments dep ON a.DepartmentId = dep.DepartmentId
    LEFT JOIN  AppointmentTokens t ON a.AppointmentId = t.AppointmentId
    WHERE a.DoctorId = @DoctorId
      AND (@Date IS NULL OR a.AppointmentDate = @Date)
    ORDER BY a.AppointmentDate DESC, a.AppointmentTime;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetAppointmentsByPatient
    @PatientId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT a.AppointmentId, a.AppointmentCode,
           a.PatientId,
           p.FirstName + ' ' + p.LastName AS PatientName,
           p.PatientCode, p.PhoneNumber AS PatientPhone,
           a.DoctorId,
           d.FirstName + ' ' + d.LastName AS DoctorName, d.DoctorCode,
           a.DepartmentId, dep.DepartmentName,
           a.AppointmentDate, a.AppointmentTime,
           a.Status, a.AppointmentType,
           a.ReasonForVisit, a.ConsultationFee,
           a.IsPaid, a.BookedAt, a.Notes,
           t.TokenNumber, t.Status AS TokenStatus
    FROM Appointments a
    INNER JOIN Patients p      ON a.PatientId    = p.PatientId
    INNER JOIN Doctors d       ON a.DoctorId     = d.DoctorId
    INNER JOIN Departments dep ON a.DepartmentId = dep.DepartmentId
    LEFT JOIN  AppointmentTokens t ON a.AppointmentId = t.AppointmentId
    WHERE a.PatientId = @PatientId
    ORDER BY a.AppointmentDate DESC, a.AppointmentTime DESC;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetNextTokenNumber
    @DoctorId  INT,
    @TokenDate DATE
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ISNULL(MAX(TokenNumber), 0) + 1 AS NextToken
    FROM AppointmentTokens
    WHERE DoctorId = @DoctorId AND TokenDate = @TokenDate;
END
GO

-- =====================================================================================
--  MEDICAL RECORD STORED PROCEDURES
-- =====================================================================================
-- Returns 3 result sets: (1) Record + vitals  (2) Diagnoses  (3) Prescriptions

CREATE OR ALTER PROCEDURE sp_GetMedicalRecordById
    @RecordId INT
AS
BEGIN
    SET NOCOUNT ON;

    -- Result set 1: Medical record header
    SELECT mr.RecordId, mr.PatientId,
           p.FirstName + ' ' + p.LastName AS PatientName, p.PatientCode,
           mr.DoctorId,
           d.FirstName + ' ' + d.LastName AS DoctorName, d.DoctorCode,
           mr.AppointmentId, mr.VisitDate, mr.ChiefComplaint,
           mr.HistoryOfPresentIllness,
           mr.HeightCm, mr.WeightKg, mr.BloodPressure,
           mr.TemperatureCelsius, mr.PulseRate,
           mr.RespiratoryRate, mr.SpO2,
           mr.ClinicalNotes, mr.FollowUpDate, mr.CreatedAt
    FROM MedicalRecords mr
    INNER JOIN Patients p ON mr.PatientId = p.PatientId
    INNER JOIN Doctors d  ON mr.DoctorId  = d.DoctorId
    WHERE mr.RecordId = @RecordId;

    -- Result set 2: Diagnoses
    SELECT DiagnosisId, MedicalRecordId, DiagnosisName,
           ICD10Code, DiagnosisType, Notes, DiagnosedAt
    FROM Diagnoses
    WHERE MedicalRecordId = @RecordId
    ORDER BY DiagnosedAt;

    -- Result set 3: Prescriptions
    SELECT pr.PrescriptionId, pr.PrescriptionCode,
           pr.PrescriptionDate, pr.AdviceNotes,
           pr.FollowUpDate, pr.IsDispensed, pr.CreatedAt
    FROM Prescriptions pr
    WHERE pr.MedicalRecordId = @RecordId;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetMedicalRecordsByPatient
    @PatientId INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT mr.RecordId, mr.DoctorId,
           d.FirstName + ' ' + d.LastName AS DoctorName, d.DoctorCode,
           mr.VisitDate, mr.ChiefComplaint,
           mr.ClinicalNotes, mr.FollowUpDate, mr.CreatedAt
    FROM MedicalRecords mr
    INNER JOIN Doctors d ON mr.DoctorId = d.DoctorId
    WHERE mr.PatientId = @PatientId
    ORDER BY mr.VisitDate DESC;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- Returns 2 result sets: (1) Prescription header  (2) Prescription items

CREATE OR ALTER PROCEDURE sp_GetPrescriptionWithItems
    @PrescriptionId INT
AS
BEGIN
    SET NOCOUNT ON;

    -- Result set 1: Prescription header
    SELECT pr.PrescriptionId, pr.PrescriptionCode, pr.MedicalRecordId,
           pr.PatientId,
           p.FirstName + ' ' + p.LastName AS PatientName,
           pr.DoctorId,
           d.FirstName + ' ' + d.LastName AS DoctorName,
           pr.PrescriptionDate, pr.AdviceNotes,
           pr.FollowUpDate, pr.IsDispensed, pr.CreatedAt
    FROM Prescriptions pr
    INNER JOIN Patients p ON pr.PatientId = p.PatientId
    INNER JOIN Doctors d  ON pr.DoctorId  = d.DoctorId
    WHERE pr.PrescriptionId = @PrescriptionId;

    -- Result set 2: Items
    SELECT pi.PrescriptionItemId, pi.MedicineId,
           m.MedicineName, m.GenericName, m.Strength, m.Form,
           pi.DosageInstruction, pi.Frequency, pi.Duration,
           pi.Quantity, pi.Instructions, pi.Route
    FROM PrescriptionItems pi
    INNER JOIN Medicines m ON pi.MedicineId = m.MedicineId
    WHERE pi.PrescriptionId = @PrescriptionId;
END
GO

-- =====================================================================================
--  PHARMACY STORED PROCEDURES
-- =====================================================================================

CREATE OR ALTER PROCEDURE sp_GetAllMedicines
AS
BEGIN
    SET NOCOUNT ON;
    SELECT m.MedicineId, m.MedicineName, m.GenericName, m.BrandName,
           m.Manufacturer, m.CategoryId, mc.CategoryName,
           m.Strength, m.Form, m.UnitPrice, m.UnitsPerStrip,
           m.RequiresPrescription, m.IsActive, m.DrugRegistrationNumber,
           ISNULL(st.StockQuantity, 0) AS StockQuantity,
           ISNULL(st.ReorderLevel, 10) AS ReorderLevel
    FROM Medicines m
    INNER JOIN MedicineCategories mc ON m.CategoryId = mc.CategoryId
    LEFT JOIN (
        SELECT MedicineId,
               SUM(QuantityInStock) AS StockQuantity,
               MAX(ReorderLevel) AS ReorderLevel
        FROM MedicineStocks
        GROUP BY MedicineId
    ) st ON m.MedicineId = st.MedicineId
    WHERE m.IsDeleted = 0
    ORDER BY m.MedicineName;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_SearchMedicines
    @SearchTerm NVARCHAR(100)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT m.MedicineId, m.MedicineName, m.GenericName, m.BrandName,
           m.Manufacturer, m.CategoryId, mc.CategoryName,
           m.Strength, m.Form, m.UnitPrice, m.UnitsPerStrip,
           m.RequiresPrescription, m.IsActive, m.DrugRegistrationNumber,
           ISNULL(st.StockQuantity, 0) AS StockQuantity,
           ISNULL(st.ReorderLevel, 10) AS ReorderLevel
    FROM Medicines m
    INNER JOIN MedicineCategories mc ON m.CategoryId = mc.CategoryId
    LEFT JOIN (
        SELECT MedicineId,
               SUM(QuantityInStock) AS StockQuantity,
               MAX(ReorderLevel) AS ReorderLevel
        FROM MedicineStocks
        GROUP BY MedicineId
    ) st ON m.MedicineId = st.MedicineId
    WHERE m.IsDeleted = 0
      AND (m.MedicineName LIKE '%' + @SearchTerm + '%'
        OR m.GenericName  LIKE '%' + @SearchTerm + '%'
        OR m.BrandName    LIKE '%' + @SearchTerm + '%')
    ORDER BY m.MedicineName;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- FIX: Changed MedicineStock â†’ MedicineStocks (plural, matches EF Core table name)

CREATE OR ALTER PROCEDURE sp_GetLowStockItems
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ms.StockId, ms.MedicineId,
           m.MedicineName, m.GenericName,
           ms.BatchNumber, ms.QuantityInStock, ms.ReorderLevel,
           ms.ExpiryDate, ms.SupplierName
    FROM MedicineStocks ms
    INNER JOIN Medicines m ON ms.MedicineId = m.MedicineId
    WHERE ms.QuantityInStock <= ms.ReorderLevel AND m.IsDeleted = 0
    ORDER BY ms.QuantityInStock;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- FIX: Changed MedicineStock â†’ MedicineStocks (plural)

CREATE OR ALTER PROCEDURE sp_GetExpiringStock
    @BeforeDate DATE
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ms.StockId, ms.MedicineId,
           m.MedicineName, m.GenericName,
           ms.BatchNumber, ms.QuantityInStock,
           ms.ExpiryDate, ms.SupplierName
    FROM MedicineStocks ms
    INNER JOIN Medicines m ON ms.MedicineId = m.MedicineId
    WHERE ms.ExpiryDate <= @BeforeDate
      AND ms.QuantityInStock > 0
      AND m.IsDeleted = 0
    ORDER BY ms.ExpiryDate;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- Returns 2 result sets: (1) Order header  (2) Order items

CREATE OR ALTER PROCEDURE sp_GetPharmacyOrderWithItems
    @OrderId INT
AS
BEGIN
    SET NOCOUNT ON;

    -- Result set 1: Order header
    SELECT po.PharmacyOrderId, po.OrderCode,
           po.PatientId,
           p.FirstName + ' ' + p.LastName AS PatientName, p.PatientCode,
           po.PrescriptionId, po.OrderDate,
           po.TotalAmount, po.DiscountAmount, po.PaidAmount,
           po.Status, po.ProcessedByUserId, po.CreatedAt
    FROM PharmacyOrders po
    LEFT JOIN Patients p ON po.PatientId = p.PatientId
    WHERE po.PharmacyOrderId = @OrderId;

    -- Result set 2: Items
    SELECT poi.OrderItemId, poi.MedicineId,
           m.MedicineName, m.GenericName, m.Strength,
           poi.Quantity, poi.UnitPrice, poi.Subtotal
    FROM PharmacyOrderItems poi
    INNER JOIN Medicines m ON poi.MedicineId = m.MedicineId
    WHERE poi.PharmacyOrderId = @OrderId;
END
GO

-- =====================================================================================
--  LABORATORY STORED PROCEDURES
-- =====================================================================================

CREATE OR ALTER PROCEDURE sp_GetAllLabTests
AS
BEGIN
    SET NOCOUNT ON;
    SELECT LabTestId, TestName, TestCode, Category, SampleType,
           Price, NormalRangeMin, NormalRangeMax, Unit,
           TurnaroundTimeHours, IsActive
    FROM LabTests
    WHERE IsDeleted = 0
    ORDER BY TestName;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- Returns 3 result sets: (1) Lab order header  (2) Lab order items  (3) Results

CREATE OR ALTER PROCEDURE sp_GetLabOrderWithResults
    @LabOrderId INT
AS
BEGIN
    SET NOCOUNT ON;

    -- Result set 1: Lab order header
    SELECT lo.LabOrderId, lo.LabOrderCode,
           lo.PatientId,
           p.FirstName + ' ' + p.LastName AS PatientName, p.PatientCode,
           lo.DoctorId,
           d.FirstName + ' ' + d.LastName AS DoctorName,
           lo.MedicalRecordId, lo.OrderDate, lo.Status,
           lo.TotalAmount, lo.IsPaid,
           lo.SampleCollectedAt, lo.SampleCollectedBy
    FROM LabOrders lo
    INNER JOIN Patients p ON lo.PatientId = p.PatientId
    INNER JOIN Doctors d  ON lo.DoctorId  = d.DoctorId
    WHERE lo.LabOrderId = @LabOrderId;

    -- Result set 2: Lab order items
    SELECT loi.LabOrderItemId, loi.LabTestId,
           lt.TestName, lt.TestCode,
           loi.Price, loi.Status
    FROM LabOrderItems loi
    INNER JOIN LabTests lt ON loi.LabTestId = lt.LabTestId
    WHERE loi.LabOrderId = @LabOrderId;

    -- Result set 3: Lab results
    SELECT lr.LabResultId, lr.LabTestId,
           lt.TestName, lt.TestCode,
           lt.NormalRangeMin, lt.NormalRangeMax, lt.Unit,
           lr.ResultValue, lr.ResultNotes, lr.IsAbnormal,
           lr.VerifiedByUserId, lr.ResultDate, lr.Status
    FROM LabResults lr
    INNER JOIN LabTests lt ON lr.LabTestId = lt.LabTestId
    WHERE lr.LabOrderId = @LabOrderId;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetPendingLabOrders
AS
BEGIN
    SET NOCOUNT ON;
    SELECT lo.LabOrderId, lo.LabOrderCode,
           lo.PatientId,
           p.FirstName + ' ' + p.LastName AS PatientName, p.PatientCode,
           lo.DoctorId,
           d.FirstName + ' ' + d.LastName AS DoctorName,
           lo.OrderDate, lo.Status, lo.TotalAmount, lo.IsPaid,
           lo.SampleCollectedAt, lo.SampleCollectedBy
    FROM LabOrders lo
    INNER JOIN Patients p ON lo.PatientId = p.PatientId
    INNER JOIN Doctors d  ON lo.DoctorId  = d.DoctorId
    WHERE lo.Status IN ('Ordered', 'SampleCollected', 'InProgress', 'Completed')
    ORDER BY
        CASE lo.Status
            WHEN 'Ordered'         THEN 1
            WHEN 'SampleCollected' THEN 2
            WHEN 'InProgress'      THEN 3
            WHEN 'Completed'       THEN 4
            ELSE 5
        END,
        lo.OrderDate DESC;
END
GO

-- =====================================================================================
--  BILLING STORED PROCEDURES
-- =====================================================================================

CREATE OR ALTER PROCEDURE sp_GetBillingDashboard
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @Today      DATE = CAST(GETDATE() AS DATE);
    DECLARE @MonthStart DATE = DATEFROMPARTS(YEAR(@Today), MONTH(@Today), 1);
    DECLARE @YearStart  DATE = DATEFROMPARTS(YEAR(@Today), 1, 1);

    SELECT
        (SELECT ISNULL(SUM(Amount), 0) FROM Payments
         WHERE Status = 'Success' AND CAST(PaymentDate AS DATE) = @Today)        AS TodaysRevenue,
        (SELECT ISNULL(SUM(Amount), 0) FROM Payments
         WHERE Status = 'Success' AND CAST(PaymentDate AS DATE) >= @MonthStart)   AS ThisMonthRevenue,
        (SELECT ISNULL(SUM(Amount), 0) FROM Payments
         WHERE Status = 'Success' AND CAST(PaymentDate AS DATE) >= @YearStart)    AS ThisYearRevenue,
        (SELECT ISNULL(SUM(DueAmount), 0) FROM Bills
         WHERE Status IN ('Unpaid', 'PartiallyPaid'))                             AS TotalOutstanding,
        (SELECT COUNT(*) FROM Bills WHERE Status = 'Unpaid')                      AS UnpaidBillCount,
        (SELECT COUNT(*) FROM Bills WHERE Status = 'PartiallyPaid')               AS PartiallyPaidBillCount,
        (SELECT COUNT(*) FROM Bills WHERE CAST(BillDate AS DATE) = @Today)        AS TodaysBillsCreated,
        (SELECT COUNT(*) FROM Payments
         WHERE Status = 'Success' AND CAST(PaymentDate AS DATE) = @Today)         AS TodaysPaymentsReceived,
        (SELECT ISNULL(SUM(DiscountAmount), 0) FROM Bills
         WHERE CAST(BillDate AS DATE) = @Today)                                   AS TodaysDiscountGiven;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- FIX: Changed INNER JOIN Users â†’ LEFT JOIN Users on sp_GetBillDetails
--      (CreatedByUserId could reference a deleted/inactive user)
-- Returns 3 result sets: (1) Bill header  (2) Bill items  (3) Payments

CREATE OR ALTER PROCEDURE sp_GetBillDetails
    @BillId INT
AS
BEGIN
    SET NOCOUNT ON;

    -- Result set 1: Bill header
    SELECT b.BillId, b.BillCode,
           b.PatientId,
           p.PatientCode,
           p.FirstName + ' ' + p.LastName AS PatientName,
           p.PhoneNumber AS PatientPhone,
           b.BillDate, b.BillType,
           b.SubTotal, b.DiscountAmount, b.DiscountReason,
           b.VatAmount, b.TotalAmount, b.PaidAmount, b.DueAmount, b.Status,
           b.CreatedByUserId, u.UserName AS CreatedByUser, b.CreatedAt
    FROM Bills b
    INNER JOIN Patients p ON b.PatientId       = p.PatientId
    LEFT JOIN  Users u    ON b.CreatedByUserId = u.Id
    WHERE b.BillId = @BillId;

    -- Result set 2: Bill items
    SELECT BillItemId, ItemDescription, ItemType,
           ReferenceId, Quantity, UnitPrice, Amount
    FROM BillItems
    WHERE BillId = @BillId;

    -- Result set 3: Payments
    SELECT py.PaymentId, py.PaymentCode, py.PaymentDate, py.Amount,
           py.PaymentMethod, py.TransactionReference, py.MFSAccountNumber,
           py.Status, py.Notes,
           u.UserName AS ReceivedBy
    FROM Payments py
    LEFT JOIN Users u ON py.ReceivedByUserId = u.Id
    WHERE py.BillId = @BillId
    ORDER BY py.PaymentDate DESC;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetUnpaidBills
AS
BEGIN
    SET NOCOUNT ON;
    SELECT b.BillId, b.BillCode,
           b.PatientId,
           p.PatientCode,
           p.FirstName + ' ' + p.LastName AS PatientName,
           p.PhoneNumber,
           b.BillDate, b.BillType,
           b.TotalAmount, b.PaidAmount, b.DueAmount, b.Status
    FROM Bills b
    INNER JOIN Patients p ON b.PatientId = p.PatientId
    WHERE b.Status IN ('Unpaid', 'PartiallyPaid')
    ORDER BY b.BillDate;
END
GO

-- =====================================================================================
--  WARD / BED STORED PROCEDURES
-- =====================================================================================

CREATE OR ALTER PROCEDURE sp_GetAllRooms
AS
BEGIN
    SET NOCOUNT ON;
    SELECT r.RoomId, r.RoomNumber, r.RoomType, r.FloorNumber,
           r.DepartmentId, d.DepartmentName,
           r.Capacity, r.DailyChargeAmount, r.IsActive,
           (SELECT COUNT(*) FROM Beds b WHERE b.RoomId = r.RoomId) AS TotalBeds,
           (SELECT COUNT(*) FROM Beds b
            WHERE b.RoomId = r.RoomId AND b.Status = 'Available')   AS AvailableBeds
    FROM Rooms r
    LEFT JOIN Departments d ON r.DepartmentId = d.DepartmentId
    WHERE r.IsActive = 1
    ORDER BY r.FloorNumber, r.RoomNumber;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetAvailableBeds
AS
BEGIN
    SET NOCOUNT ON;
    SELECT b.BedId, b.BedNumber, b.BedType, b.DailyChargeAmount,
           r.RoomId, r.RoomNumber, r.RoomType, r.FloorNumber,
           d.DepartmentName
    FROM Beds b
    INNER JOIN Rooms r       ON b.RoomId       = r.RoomId
    LEFT JOIN  Departments d ON r.DepartmentId = d.DepartmentId
    WHERE b.Status = 'Available' AND r.IsActive = 1
    ORDER BY r.FloorNumber, r.RoomNumber, b.BedNumber;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_GetActiveAllocations
AS
BEGIN
    SET NOCOUNT ON;
    SELECT ba.AllocationId, ba.BedId,
           b.BedNumber,
           r.RoomNumber, r.RoomType, r.FloorNumber,
           ba.PatientId,
           p.PatientCode,
           p.FirstName + ' ' + p.LastName AS PatientName,
           ba.AdmittedByDoctorId,
           doc.FirstName + ' ' + doc.LastName AS DoctorName,
           ba.AdmissionDate, ba.ExpectedDischargeDate, ba.ActualDischargeDate,
           ba.AdmissionReason, ba.DischargeNotes, ba.Status
    FROM BedAllocations ba
    INNER JOIN Beds b     ON ba.BedId      = b.BedId
    INNER JOIN Rooms r    ON b.RoomId      = r.RoomId
    INNER JOIN Patients p ON ba.PatientId  = p.PatientId
    LEFT JOIN  Doctors doc ON ba.AdmittedByDoctorId = doc.DoctorId
    ORDER BY
        CASE WHEN ba.Status = 'Active' THEN 0 ELSE 1 END,
        ba.AdmissionDate DESC;
END
GO

-- =====================================================================================
--  NOTIFICATION STORED PROCEDURES
-- =====================================================================================

CREATE OR ALTER PROCEDURE sp_GetUserNotifications
    @UserId     INT,
    @UnreadOnly BIT = 0
AS
BEGIN
    SET NOCOUNT ON;
    SELECT NotificationId, UserId, Title, Message, MessageBangla,
           Type, Channel, IsRead, SentAt,
           ReferenceType, ReferenceId, CreatedAt
    FROM Notifications
    WHERE UserId = @UserId
      AND (@UnreadOnly = 0 OR IsRead = 0)
    ORDER BY CreatedAt DESC;
END
GO

-- â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

CREATE OR ALTER PROCEDURE sp_MarkNotificationsRead
    @UserId         INT,
    @NotificationId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    IF @NotificationId IS NOT NULL
        UPDATE Notifications
        SET IsRead = 1
        WHERE NotificationId = @NotificationId AND UserId = @UserId;
    ELSE
        UPDATE Notifications
        SET IsRead = 1
        WHERE UserId = @UserId AND IsRead = 0;

    SELECT @@ROWCOUNT AS RowsAffected;
END
GO

-- =====================================================================================
--  AUDIT LOG STORED PROCEDURES
-- =====================================================================================

CREATE OR ALTER PROCEDURE sp_GetAuditLogs
    @UserId     INT           = NULL,
    @EntityName NVARCHAR(100) = NULL,
    @Action     NVARCHAR(100) = NULL,
    @FromDate   DATETIME2     = NULL,
    @ToDate     DATETIME2     = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT TOP(500)
           al.AuditLogId, al.UserId, u.UserName,
           al.Action, al.EntityName, al.EntityId,
           al.OldValues, al.NewValues,
           al.IPAddress, al.UserAgent, al.Timestamp
    FROM AuditLogs al
    LEFT JOIN Users u ON al.UserId = u.Id
    WHERE (@UserId     IS NULL OR al.UserId     = @UserId)
      AND (@EntityName IS NULL OR al.EntityName = @EntityName)
      AND (@Action     IS NULL OR al.Action     = @Action)
      AND (@FromDate   IS NULL OR al.Timestamp >= @FromDate)
      AND (@ToDate     IS NULL OR al.Timestamp <= @ToDate)
    ORDER BY al.Timestamp DESC;
END
GO

PRINT 'All 34 HMS stored procedures created/updated successfully.';
GO

