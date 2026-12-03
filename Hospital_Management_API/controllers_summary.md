# HMS Controllers — Complete Summary

> **Build Status:** ✅ 0 Errors, 0 Warnings

## Architecture

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Read Operations** | Dapper + Stored Procedures | Maximum performance for queries |
| **Write Operations** | EF Core Repositories | Type-safe mutations with change tracking |
| **File Storage** | `IWebHostEnvironment.WebRootPath` | All static files in `wwwroot/` |
| **Auth** | JWT + Role-based (`[Authorize(Roles = "...")]`) | Per-endpoint access control |
| **Audit** | `IAuditLogRepository.LogAsync()` | Every CUD operation logged |

## Controllers Created (14 total)

### 1. [AuthController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/AuthController.cs) *(pre-existing)*
- `POST /api/auth/register` — User registration
- `POST /api/auth/login` — JWT login with refresh token
- `POST /api/auth/refresh-token` — Token rotation
- `POST /api/auth/revoke-token` — Token revocation
- `GET /api/auth/me` — Current user info

### 2. [DepartmentController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/DepartmentController.cs)
- `GET /api/department` — All departments (SP)
- `GET /api/department/{id}` — Single department (SP)
- `GET /api/department/{id}/doctors` — Department + doctors (SP multi-result)
- `POST /api/department` — Create (SP)
- `PUT /api/department/{id}` — Update (SP)
- `DELETE /api/department/{id}` — Soft delete (SP)

### 3. [DoctorController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/DoctorController.cs)
- `GET /api/doctor` — All doctors (SP)
- `GET /api/doctor/{id}` — Single doctor (SP)
- `GET /api/doctor/search?term=xxx` — Search (SP)
- `GET /api/doctor/department/{deptId}` — By department (SP)
- `GET /api/doctor/available` — Available doctors (SP)
- `GET /api/doctor/{id}/schedules` — Schedules (SP)
- `POST /api/doctor` — Create doctor
- `PUT /api/doctor/{id}` — Update doctor
- `DELETE /api/doctor/{id}` — Soft delete
- `POST /api/doctor/{id}/schedule` — Add schedule
- `PUT /api/doctor/schedule/{scheduleId}` — Update schedule
- `DELETE /api/doctor/schedule/{scheduleId}` — Delete schedule

### 4. [PatientController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/PatientController.cs)
- `GET /api/patient` — All patients (SP)
- `GET /api/patient/{id}` — Single patient (SP)
- `GET /api/patient/search?term=xxx` — Search (SP)
- `GET /api/patient/recent?count=20` — Recent patients (SP)
- `GET /api/patient/{id}/appointments` — Patient appointments (SP)
- `GET /api/patient/{id}/medical-records` — Patient records (SP)
- `POST /api/patient` — Register patient (NID/phone duplicate check)
- `PUT /api/patient/{id}` — Update patient
- `DELETE /api/patient/{id}` — Soft delete

### 5. [AppointmentController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/AppointmentController.cs)
- `GET /api/appointment` — All (SP)
- `GET /api/appointment/{id}` — With token details (SP)
- `GET /api/appointment/today` — Today's appointments (SP)
- `GET /api/appointment/doctor/{doctorId}?date=xxx` — By doctor (SP)
- `GET /api/appointment/patient/{patientId}` — By patient (SP)
- `GET /api/appointment/status/{status}` — By status
- `POST /api/appointment` — Create with auto-token generation
- `PUT /api/appointment/{id}` — Update
- `PUT /api/appointment/{id}/status` — Status update
- `POST /api/appointment/{id}/token` — Generate token
- `PUT /api/appointment/token/{tokenId}/status` — Update token
- `GET /api/appointment/tokens/doctor/{doctorId}` — Doctor's tokens

### 6. [MedicalRecordController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/MedicalRecordController.cs)
- `GET /api/medicalrecord/{id}` — Record + diagnoses + prescriptions (SP multi-result)
- `GET /api/medicalrecord/patient/{patientId}` — By patient (SP)
- `GET /api/medicalrecord/doctor/{doctorId}` — By doctor
- `POST /api/medicalrecord` — Create with inline diagnoses
- `PUT /api/medicalrecord/{id}` — Update
- `POST /api/medicalrecord/{recordId}/diagnosis` — Add diagnosis
- `GET /api/medicalrecord/{recordId}/diagnoses` — Get diagnoses
- `GET /api/medicalrecord/prescription/{id}` — Prescription + items (SP multi-result)
- `GET /api/medicalrecord/prescription/undispensed` — Undispensed list
- `POST /api/medicalrecord/{recordId}/prescription` — Create prescription + items
- `PUT /api/medicalrecord/prescription/{id}/dispense` — Mark dispensed

### 7. [PharmacyController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/PharmacyController.cs)
- **Categories:** CRUD (`/api/pharmacy/categories`)
- **Medicines:** All, search, by category, CRUD (`/api/pharmacy/medicines`)
- **Stock:** By medicine, low stock (SP), expiring (SP), add/update (`/api/pharmacy/stock`)
- **Orders:** Pending, by patient/status, create with stock deduction, status update (`/api/pharmacy/orders`)

### 8. [LabController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/LabController.cs)
- **Tests:** Catalog CRUD, search, by category (`/api/lab/tests`)
- **Orders:** Pending (SP), by patient/doctor/status, create with auto-pricing, status/payment update (`/api/lab/orders`)
- **Results:** Pending, abnormal, create with auto-order-completion, verify (`/api/lab/results`)

### 9. [BillingController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/BillingController.cs)
- **Dashboard:** `GET /api/billing/dashboard` (SP)
- **Revenue:** Daily, monthly, payment method summary, bill type summary
- **Bills:** All, by patient/status/date, unpaid (SP), details (SP multi-result), create with auto-calculation
- **Payments:** Create with bill auto-update, by bill/date/method

### 10. [WardController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/WardController.cs)
- **Rooms:** All (SP), by type/department, CRUD (`/api/ward/rooms`)
- **Beds:** Available (SP), by room/status, CRUD (`/api/ward/beds`)
- **Allocations:** Active (SP), admit, discharge, transfer with auto bed-status update (`/api/ward/allocations`)

### 11. [NotificationController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/NotificationController.cs)
- `GET /api/notification` — My notifications (SP)
- `GET /api/notification/unread-count` — Unread count
- `PUT /api/notification/{id}/read` — Mark read (SP)
- `PUT /api/notification/read-all` — Mark all read (SP)
- `POST /api/notification` — Send notification
- `POST /api/notification/bulk` — Bulk send
- `DELETE /api/notification/{id}` — Delete (ownership check)

### 12. [AuditLogController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/AuditLogController.cs)
- `GET /api/auditlog` — Filtered query (SP) — by user/entity/action/date
- `GET /api/auditlog/user/{userId}` — By user
- `GET /api/auditlog/entity/{entityName}` — By entity
- `GET /api/auditlog/action/{action}` — By action
- `GET /api/auditlog/daterange` — By date range

### 13. [FileController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/FileController.cs)
- `POST /api/file/upload` — Upload to `wwwroot/uploads/`
- `POST /api/file/upload-multiple` — Multi-upload (max 10)
- `POST /api/file/upload-profile-image` — Profile image to `wwwroot/images/profiles/`
- `GET /api/file/{id}/download` — Download file
- `GET /api/file/entity/{type}/{id}` — Files by entity
- `DELETE /api/file/{id}` — Delete file + physical removal

### 14. [UserController.cs](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/Controllers/UserController.cs)
- `GET /api/user` — All users
- `GET /api/user/{id}` — User with roles
- `GET /api/user/me` — Current user
- `GET /api/user/role/{roleName}` — Users by role
- `PUT /api/user/{id}/toggle-active` — Activate/deactivate
- `POST /api/user/{userId}/roles/{roleId}` — Assign role
- `DELETE /api/user/{userId}/roles/{roleId}` — Remove role
- `DELETE /api/user/{id}` — Soft delete

## Files Created

| File | Purpose |
|------|---------|
| [HMS_StoredProcedures.sql](file:///g:/Game/Final_Project/Hospital_Management_API/Hospital_Management_API/HMS_StoredProcedures.sql) | All stored procedures for fast reads |
| 13 Controller files | Complete API layer |
| Dapper NuGet package | Lightweight stored procedure execution |

> [!TIP]
> Run `HMS_StoredProcedures.sql` on your SQL Server database before testing the API endpoints that use stored procedures.
