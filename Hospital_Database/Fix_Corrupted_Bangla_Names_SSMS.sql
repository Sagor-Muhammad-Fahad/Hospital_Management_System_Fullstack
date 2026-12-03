/* =====================================================================================
   ISDBCARE HOSPITAL MANAGEMENT SYSTEM (HMS_DB)
   TARGETED, ROLLBACK-FIRST REPAIR SCRIPT FOR CORRUPTED BANGLADESHI NAMES
   Target Server   : DESKTOP-IATB19C
   Target Database : HMS_DB
   Encoding        : UTF-8 with BOM (Unicode N'...' literals)

   HOW TO USE IN SSMS:
   1. Preview Mode (Default):
      Keep @CommitChanges = 0 and execute (F5).
      The script validates target rows, runs the updates inside a transaction,
      outputs the exact rows and fields that would change, and ROLLS BACK.
   2. Commit Mode:
      After reviewing the preview result set, change @CommitChanges = 1 (line 26)
      and execute (F5) to permanently commit the repairs.
   3. Idempotency / Second Run:
      Running the script again after a commit makes 0 changes while still
      verifying that no target row has drifted to an unexpected value.
   ===================================================================================== */

USE [HMS_DB];
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @CommitChanges BIT = 0; -- 0 = PREVIEW & ROLLBACK (Default) | 1 = COMMIT REPAIRS

BEGIN TRY
    IF DB_NAME() <> N'HMS_DB'
    BEGIN
        THROW 51000, N'ABORT: Current database is not HMS_DB. Please switch to HMS_DB before running.', 1;
    END;

    BEGIN TRANSACTION;

    DECLARE @AuditOutput TABLE (
        SectionOrder       INT           NOT NULL,
        TableName          NVARCHAR(50)  NOT NULL,
        RecordId           INT           NOT NULL,
        RecordCode         NVARCHAR(20)  NOT NULL,
        OldFirstNameBangla NVARCHAR(100) NULL,
        NewFirstNameBangla NVARCHAR(100) NULL,
        OldLastNameBangla  NVARCHAR(100) NULL,
        NewLastNameBangla  NVARCHAR(100) NULL
    );

    /* =================================================================================
       SECTION 1: dbo.Patients BANGLA NAME REPAIRS (PatientId 16..30 / PAT-2001..PAT-2015)
       ================================================================================= */
    DECLARE @PatientRepairs TABLE (
        PatientId                INT           PRIMARY KEY,
        PatientCode              NVARCHAR(20)  NOT NULL,
        CorruptedFirstNameBangla NVARCHAR(100) NOT NULL,
        ProposedFirstNameBangla  NVARCHAR(100) NOT NULL,
        CorruptedLastNameBangla  NVARCHAR(100) NOT NULL,
        ProposedLastNameBangla   NVARCHAR(100) NOT NULL
    );

    INSERT INTO @PatientRepairs (
        PatientId, PatientCode,
        CorruptedFirstNameBangla, ProposedFirstNameBangla,
        CorruptedLastNameBangla,  ProposedLastNameBangla
    )
    VALUES
        (16, N'PAT-2001', N'à¦¤à¦¾à¦¨à¦­à§€à¦°',         N'তানভীর',   N'à¦†à¦¹à¦®à§‡à¦¦',             N'আহমেদ'),
        (17, N'PAT-2002', N'à¦¨à§à¦¸à¦°à¦¾à¦¤',         N'নুসরাত',   N'à¦œà¦¾à¦¹à¦¾à¦¨',             N'জাহান'),
        (18, N'PAT-2003', N'à¦®à¦¾à¦¹à¦®à§à¦¦à§à¦²',   N'মাহমুদুল', N'à¦¹à¦¾à¦¸à¦¾à¦¨',             N'হাসান'),
        (19, N'PAT-2004', N'à¦«à¦¾à¦°à¦œà¦¾à¦¨à¦¾',     N'ফারজানা',  N'à¦‡à§Ÿà¦¾à¦¸à¦®à¦¿à¦¨',       N'ইয়াসমিন'),
        (20, N'PAT-2005', N'à¦¸à§à¦¬à§à¦°à¦¤',         N'সুব্রত',   N'à¦šà¦•à§à¦°à¦¬à¦°à§à¦¤à§€', N'চক্রবর্তী'),
        (21, N'PAT-2006', N'à¦†à§Ÿà§‡à¦¶à¦¾',           N'আয়েশা',   N'à¦¸à¦¿à¦¦à§à¦¦à¦¿à¦•à¦¾',     N'সিদ্দিকা'),
        (22, N'PAT-2007', N'à¦®à§‡à¦¹à§‡à¦¦à§€',         N'মেহেদী',   N'à¦¹à¦¾à¦¸à¦¾à¦¨',             N'হাসান'),
        (23, N'PAT-2008', N'à¦¤à¦¸à¦²à¦¿à¦®à¦¾',         N'তসলিমা',   N'à¦¬à§‡à¦—à¦®',               N'বেগম'),
        (24, N'PAT-2009', N'à¦†à¦°à¦¾à¦«à¦¾à¦¤',         N'আরাফাত',   N'à¦‡à¦¸à¦²à¦¾à¦®',             N'ইসলাম'),
        (25, N'PAT-2010', N'à¦¶à¦¾à¦°à¦®à¦¿à¦¨',         N'শারমিন',   N'à¦¸à§à¦²à¦¤à¦¾à¦¨à¦¾',       N'সুলতানা'),
        (26, N'PAT-2011', N'à¦†à¦¬à§à¦¦à§à¦°',         N'আব্দুর',   N'à¦°à¦¹à¦¿à¦®',               N'রহিম'),
        (27, N'PAT-2012', N'à¦¸à¦¾à¦¦à¦¿à§Ÿà¦¾',         N'সাদিয়া',   N'à¦†à¦«à¦°à¦¿à¦¨',             N'আফরিন'),
        (28, N'PAT-2013', N'à¦¨à¦¾à¦œà¦®à§à¦²',         N'নাজমুল',   N'à¦¹à§à¦¦à¦¾',               N'হুদা'),
        (29, N'PAT-2014', N'à¦®à§‹à¦°à¦¶à§‡à¦¦',         N'মোরশেদ',   N'à¦†à¦²à¦®',                 N'আলম'),
        (30, N'PAT-2015', N'à¦¤à¦¾à¦¹à¦®à¦¿à¦¨à¦¾',     N'তাহমিনা',  N'à¦†à¦•à§à¦¤à¦¾à¦°',         N'আক্তার');

    -- Verify all 15 target Patient rows exist with matching PK + PatientCode
    IF EXISTS (
        SELECT 1
        FROM @PatientRepairs r
        LEFT JOIN dbo.Patients p ON p.PatientId = r.PatientId AND p.PatientCode = r.PatientCode
        WHERE p.PatientId IS NULL
    )
    BEGIN
        THROW 51001, N'ABORT: One or more target rows in dbo.Patients are missing or have a mismatched PatientCode.', 1;
    END;

    -- Abort if any target Patient row has changed to an unexpected value since the preview
    IF EXISTS (
        SELECT 1
        FROM @PatientRepairs r
        INNER JOIN dbo.Patients p ON p.PatientId = r.PatientId
        WHERE p.FirstNameBangla COLLATE Latin1_General_100_BIN2 NOT IN (
                  r.CorruptedFirstNameBangla COLLATE Latin1_General_100_BIN2,
                  r.ProposedFirstNameBangla  COLLATE Latin1_General_100_BIN2
              )
           OR p.LastNameBangla COLLATE Latin1_General_100_BIN2 NOT IN (
                  r.CorruptedLastNameBangla COLLATE Latin1_General_100_BIN2,
                  r.ProposedLastNameBangla  COLLATE Latin1_General_100_BIN2
              )
           OR p.FirstNameBangla IS NULL
           OR p.LastNameBangla IS NULL
    )
    BEGIN
        THROW 51002, N'ABORT: One or more dbo.Patients Bangla name values have changed since the preview.', 1;
    END;

    -- Perform targeted update on dbo.Patients where values still match the corrupted preview state
    UPDATE p
    SET p.FirstNameBangla = CASE
            WHEN p.FirstNameBangla COLLATE Latin1_General_100_BIN2 = r.CorruptedFirstNameBangla COLLATE Latin1_General_100_BIN2
            THEN r.ProposedFirstNameBangla
            ELSE p.FirstNameBangla
        END,
        p.LastNameBangla = CASE
            WHEN p.LastNameBangla COLLATE Latin1_General_100_BIN2 = r.CorruptedLastNameBangla COLLATE Latin1_General_100_BIN2
            THEN r.ProposedLastNameBangla
            ELSE p.LastNameBangla
        END
    OUTPUT
        1,
        N'dbo.Patients',
        inserted.PatientId,
        inserted.PatientCode,
        deleted.FirstNameBangla,
        inserted.FirstNameBangla,
        deleted.LastNameBangla,
        inserted.LastNameBangla
    INTO @AuditOutput (
        SectionOrder, TableName, RecordId, RecordCode,
        OldFirstNameBangla, NewFirstNameBangla, OldLastNameBangla, NewLastNameBangla
    )
    FROM dbo.Patients p
    INNER JOIN @PatientRepairs r ON p.PatientId = r.PatientId
    WHERE p.FirstNameBangla COLLATE Latin1_General_100_BIN2 = r.CorruptedFirstNameBangla COLLATE Latin1_General_100_BIN2
       OR p.LastNameBangla  COLLATE Latin1_General_100_BIN2 = r.CorruptedLastNameBangla  COLLATE Latin1_General_100_BIN2;


    /* =================================================================================
       SECTION 2: dbo.Doctors BANGLA NAME REPAIRS (DoctorId 11..20 / DOC-1001..DOC-1010)
       Kept in a separate, reviewable section. Updates only rows still holding the
       corrupted mojibake text; safely makes zero changes if already repaired.
       ================================================================================= */
    DECLARE @DoctorRepairs TABLE (
        DoctorId                 INT           PRIMARY KEY,
        DoctorCode               NVARCHAR(20)  NOT NULL,
        CorruptedFirstNameBangla NVARCHAR(100) NOT NULL,
        ProposedFirstNameBangla  NVARCHAR(100) NOT NULL,
        CorruptedLastNameBangla  NVARCHAR(100) NOT NULL,
        ProposedLastNameBangla   NVARCHAR(100) NOT NULL
    );

    INSERT INTO @DoctorRepairs (
        DoctorId, DoctorCode,
        CorruptedFirstNameBangla, ProposedFirstNameBangla,
        CorruptedLastNameBangla,  ProposedLastNameBangla
    )
    VALUES
        (11, N'DOC-1001', N'à¦…à¦§à§à¦¯à¦¾à¦ªà¦• à¦¡à¦¾. à¦à¦® à¦†à¦¬à§à¦¦à§à¦²à§à¦²à¦¾à¦¹ à¦†à¦² à¦¶à¦¾à¦«à§€', N'অধ্যাপক ডা. এম আব্দুল্লাহ আল শাফী', N'à¦®à¦œà§à¦®à¦¦à¦¾à¦°',               N'মজুমদার'),
        (12, N'DOC-1002', N'à¦…à¦§à§à¦¯à¦¾à¦ªà¦• à¦¡à¦¾. à¦•à¦¾à¦œà§€ à¦¦à§€à¦¨',                               N'অধ্যাপক ডা. কাজী দীন',             N'à¦®à§‹à¦¹à¦¾à¦®à§à¦®à¦¦',           N'মোহাম্মদ'),
        (13, N'DOC-1003', N'à¦…à¦§à§à¦¯à¦¾à¦ªà¦• à¦¡à¦¾. à¦ à¦¬à¦¿ à¦à¦®',                                     N'অধ্যাপক ডা. এ বি এম',              N'à¦†à¦¬à§à¦¦à§à¦²à§à¦²à¦¾à¦¹',     N'আব্দুল্লাহ'),
        (14, N'DOC-1004', N'à¦…à¦§à§à¦¯à¦¾à¦ªà¦• à¦¡à¦¾. à¦ªà§à¦°à¦¾à¦£ à¦—à§‹à¦ªà¦¾à¦²',                       N'অধ্যাপক ডা. প্রাণ গোপাল',          N'à¦¦à¦¤à§à¦¤',                       N'দত্ত'),
        (15, N'DOC-1005', N'à¦…à¦§à§à¦¯à¦¾à¦ªà¦• à¦¡à¦¾. à¦¸à¦¾à§Ÿà§‡à¦¬à¦¾',                                   N'অধ্যাপক ডা. সায়েবা',               N'à¦†à¦–à¦¤à¦¾à¦°',                   N'আখতার'),
        (16, N'DOC-1006', N'à¦…à¦§à§à¦¯à¦¾à¦ªà¦• à¦¡à¦¾. à¦®à¦¾à¦®à§à¦¨ à¦†à¦² à¦®à¦¾à¦¹à¦¤à¦¾à¦¬',             N'অধ্যাপক ডা. মামুন আল মাহতাব',      N'à¦¸à§à¦¬à¦ªà§à¦¨à§€à¦²',           N'স্বপ্নীল'),
        (17, N'DOC-1007', N'à¦…à¦§à§à¦¯à¦¾à¦ªà¦• à¦¡à¦¾. à¦®à§‹à¦¹à¦¾à¦®à§à¦®à¦¦',                             N'অধ্যাপক ডা. মোহাম্মদ',             N'à¦¸à¦¹à¦¿à¦¦à§à¦²à§à¦²à¦¾',       N'সহিদুল্লা'),
        (18, N'DOC-1008', N'à¦…à¦§à§à¦¯à¦¾à¦ªà¦• à¦¡à¦¾. à¦à¦® à¦†à¦®à¦œà¦¾à¦¦',                               N'অধ্যাপক ডা. এম আমজাদ',             N'à¦¹à§‹à¦¸à§‡à¦¨',                   N'হোসেন'),
        (19, N'DOC-1009', N'à¦…à¦§à§à¦¯à¦¾à¦ªà¦• à¦¡à¦¾. à¦¹à¦¾à¦°à§à¦¨-à¦…à¦°',                               N'অধ্যাপক ডা. হারুন-অর',             N'à¦°à¦¶à¦¿à¦¦',                       N'রশিদ'),
        (20, N'DOC-1010', N'à¦…à¦§à§à¦¯à¦¾à¦ªà¦• à¦¡à¦¾. à¦•à¦¨à¦• à¦•à¦¾à¦¨à§à¦¤à¦¿',                         N'অধ্যাপক ডা. কনক কান্তি',           N'à¦¬à§œà§à§Ÿà¦¾',                   N'বড়ুয়া');

    -- Verify all 10 target Doctor rows exist with matching PK + DoctorCode
    IF EXISTS (
        SELECT 1
        FROM @DoctorRepairs r
        LEFT JOIN dbo.Doctors d ON d.DoctorId = r.DoctorId AND d.DoctorCode = r.DoctorCode
        WHERE d.DoctorId IS NULL
    )
    BEGIN
        THROW 51003, N'ABORT: One or more target rows in dbo.Doctors are missing or have a mismatched DoctorCode.', 1;
    END;

    -- Abort if any target Doctor row has changed to an unexpected value since the preview
    IF EXISTS (
        SELECT 1
        FROM @DoctorRepairs r
        INNER JOIN dbo.Doctors d ON d.DoctorId = r.DoctorId
        WHERE d.FirstNameBangla COLLATE Latin1_General_100_BIN2 NOT IN (
                  r.CorruptedFirstNameBangla COLLATE Latin1_General_100_BIN2,
                  r.ProposedFirstNameBangla  COLLATE Latin1_General_100_BIN2
              )
           OR d.LastNameBangla COLLATE Latin1_General_100_BIN2 NOT IN (
                  r.CorruptedLastNameBangla COLLATE Latin1_General_100_BIN2,
                  r.ProposedLastNameBangla  COLLATE Latin1_General_100_BIN2
              )
           OR d.FirstNameBangla IS NULL
           OR d.LastNameBangla IS NULL
    )
    BEGIN
        THROW 51004, N'ABORT: One or more dbo.Doctors Bangla name values have changed to an unexpected value.', 1;
    END;

    -- Perform targeted update on dbo.Doctors where values still match the corrupted preview state
    UPDATE d
    SET d.FirstNameBangla = CASE
            WHEN d.FirstNameBangla COLLATE Latin1_General_100_BIN2 = r.CorruptedFirstNameBangla COLLATE Latin1_General_100_BIN2
            THEN r.ProposedFirstNameBangla
            ELSE d.FirstNameBangla
        END,
        d.LastNameBangla = CASE
            WHEN d.LastNameBangla COLLATE Latin1_General_100_BIN2 = r.CorruptedLastNameBangla COLLATE Latin1_General_100_BIN2
            THEN r.ProposedLastNameBangla
            ELSE d.LastNameBangla
        END
    OUTPUT
        2,
        N'dbo.Doctors',
        inserted.DoctorId,
        inserted.DoctorCode,
        deleted.FirstNameBangla,
        inserted.FirstNameBangla,
        deleted.LastNameBangla,
        inserted.LastNameBangla
    INTO @AuditOutput (
        SectionOrder, TableName, RecordId, RecordCode,
        OldFirstNameBangla, NewFirstNameBangla, OldLastNameBangla, NewLastNameBangla
    )
    FROM dbo.Doctors d
    INNER JOIN @DoctorRepairs r ON d.DoctorId = r.DoctorId
    WHERE d.FirstNameBangla COLLATE Latin1_General_100_BIN2 = r.CorruptedFirstNameBangla COLLATE Latin1_General_100_BIN2
       OR d.LastNameBangla  COLLATE Latin1_General_100_BIN2 = r.CorruptedLastNameBangla  COLLATE Latin1_General_100_BIN2;


    /* =================================================================================
       SECTION 3: PRIVACY-SAFE PREVIEW / AUDIT RESULT SET
       Returns ONLY Record Key, Record Code, Column Name, Current Value, Proposed Value
       ================================================================================= */
    SELECT
        a.TableName,
        a.RecordId   AS RecordKey,
        a.RecordCode,
        v.ColumnName,
        v.CurrentValue,
        v.ProposedValue,
        CASE WHEN @CommitChanges = 1 THEN N'COMMITTED' ELSE N'PREVIEW (ROLLED BACK)' END AS ExecutionDisposition
    FROM @AuditOutput a
    CROSS APPLY (
        VALUES
            (1, N'FirstNameBangla', a.OldFirstNameBangla, a.NewFirstNameBangla),
            (2, N'LastNameBangla',  a.OldLastNameBangla,  a.NewLastNameBangla)
    ) v (ColOrder, ColumnName, CurrentValue, ProposedValue)
    WHERE v.CurrentValue COLLATE Latin1_General_100_BIN2 <> v.ProposedValue COLLATE Latin1_General_100_BIN2
    ORDER BY a.SectionOrder, a.RecordId, v.ColOrder;

    DECLARE @RowsChanged INT = (SELECT COUNT(1) FROM @AuditOutput);

    IF @CommitChanges = 1
    BEGIN
        COMMIT TRANSACTION;
        PRINT CONCAT(N'SUCCESS [COMMIT MODE]: Transaction committed. Rows updated: ', @RowsChanged, N'.');
    END
    ELSE
    BEGIN
        ROLLBACK TRANSACTION;
        PRINT CONCAT(N'PREVIEW COMPLETE [ROLLBACK MODE]: Transaction rolled back. Rows that would be updated: ', @RowsChanged, N'. Set @CommitChanges = 1 to commit.');
    END;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
    BEGIN
        ROLLBACK TRANSACTION;
    END;

    DECLARE @ErrMsg  NVARCHAR(4000) = ERROR_MESSAGE();
    DECLARE @ErrNum  INT            = ERROR_NUMBER();
    DECLARE @ErrLine INT            = ERROR_LINE();

    PRINT CONCAT(N'ERROR ', @ErrNum, N' at line ', @ErrLine, N': ', @ErrMsg);
    THROW;
END CATCH;
GO
