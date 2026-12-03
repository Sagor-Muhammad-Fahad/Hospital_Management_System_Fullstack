-- ============================================================================
-- HMS Migration: Make Doctor.UserId Nullable and Add Filtered Unique Index
-- Database: HMS_DB
-- ============================================================================

USE HMS_DB;
GO

-- 1. Drop existing unique index on Doctors(UserId) if present
IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Doctors_UserId' AND object_id = OBJECT_ID('Doctors'))
BEGIN
    DROP INDEX IX_Doctors_UserId ON Doctors;
    PRINT 'Dropped index IX_Doctors_UserId';
END
GO

-- 2. Alter column Doctors.UserId to allow NULLs
ALTER TABLE Doctors ALTER COLUMN UserId INT NULL;
PRINT 'Altered Doctors.UserId to INT NULL';
GO

-- 3. Re-create unique index as a filtered index (ignores NULLs)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Doctors_UserId' AND object_id = OBJECT_ID('Doctors'))
BEGIN
    CREATE UNIQUE INDEX IX_Doctors_UserId ON Doctors(UserId) WHERE UserId IS NOT NULL;
    PRINT 'Created filtered unique index IX_Doctors_UserId';
END
GO

-- 4. Update stored procedures sp_GetAllDoctors and sp_GetDoctorById to return UserName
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

PRINT 'Doctor UserId migration completed successfully.';
GO
