
# 🏥 IsDBCare Hospital Management System

**Enterprise Hospital & Diagnostic ERP | ASP.NET Core 9 + Angular 21 + React 19 + SQL Server**

IsDBCare is a full-stack, bilingual (English / বাংলা) Hospital Management System designed for real-world Bangladeshi hospital workflows. It combines a React 19 public hospital portal with an Angular 21 clinical and administrative dashboard, powered by an ASP.NET Core 9 Web API and SQL Server.

## ✨ Key Features

- **Authentication & RBAC:** ASP.NET Identity, JWT authentication, refresh tokens, and 7 role-based access policies.
- **Public Hospital Portal:** Departments, specialist doctors, diagnostic pricing, health tips, and online appointment booking.
- **Bilingual UI:** English and বাংলা localization, Bangla numerals, and Light/Dark themes.
- **Patient Management:** Patient registration, profiles, medical history, and appointment scheduling.
- **Doctor Management:** Doctor profiles, BMDC registration, consultation fees, and weekly schedules.
- **Clinical Records:** Patient vitals, ICD diagnoses, clinical notes, and digital prescriptions.
- **Laboratory Management:** Test catalogs, lab orders, sample tracking, results, and downloadable PDF reports.
- **Pharmacy & Inventory:** Medicine management, batch-level stock, expiry alerts, and prescription dispensing.
- **Smart Billing:** Automatic charge discovery, invoice generation, discounts, VAT, and multiple payment methods.
- **Ward Management:** Room and bed allocation, patient admission, transfer, and discharge.
- **Analytics & Audit Logs:** Revenue reports, KPI dashboards, notifications, and system activity tracking.

## 🧰 Technology Stack

| Layer | Technologies |
|---|---|
| Backend | ASP.NET Core 9 Web API, C# |
| ORM & Data Access | EF Core 9, Dapper |
| Frontend ERP | Angular 21, TypeScript, Signals |
| Public Portal | React 19, TSX |
| Database | Microsoft SQL Server |
| Authentication | ASP.NET Identity, JWT |
| UI & Styling | Bootstrap 5.3, Bootstrap Icons, SCSS |
| Charts | Chart.js |
| API Documentation | Swagger / OpenAPI |
| Reporting | PDF Generation |

## 🏗️ Architecture

The application follows a hybrid frontend and backend architecture:

- **React 19:** Handles the public-facing hospital website.
- **Angular 21:** Manages the internal ERP dashboard, authentication, routing, state management, and localization.
- **ASP.NET Core 9:** Provides RESTful APIs, authentication, business logic, and authorization.
- **EF Core 9:** Handles transactional database operations and entity management.
- **Dapper:** Handles optimized reporting and stored procedure execution.
- **SQL Server:** Stores hospital, clinical, financial, and administrative data.

### Smart Billing & Transaction Safety

- Automatically discovers eligible unpaid appointment and laboratory charges.
- Prevents duplicate billing through server-side validation.
- Uses Serializable SQL transactions with `UPDLOCK` and `HOLDLOCK`.
- Synchronizes appointment and laboratory payment statuses after successful payment.

## 📁 Project Structure

```text
IsDBCare_Hospital_Management_System_fullstack/
│
├── Hospital_Database/
│   ├── HMS_Full_Database_And_StoredProcedures.sql
│   ├── HMS_Bangladesh_Verified_Seed.sql
│   └── Database migration scripts
│
├── Hospital_Management_API/
│   └── Hospital_Management_API/
│       ├── Controllers/
│       ├── Interface/
│       ├── Repository/
│       ├── Models/
│       ├── ViewModels/
│       ├── Migrations/
│       └── Program.cs
│
├── Hospital_Frontend/
│   └── src/app/
│       ├── core/
│       ├── shared/
│       └── features/
│           ├── home/react/
│           ├── auth/
│           ├── dashboard/
│           ├── appointments/
│           ├── patients/
│           ├── doctors/
│           ├── medical-records/
│           ├── lab/
│           ├── pharmacy/
│           ├── billing/
│           ├── ward/
│           └── users/
│
├── screenshots/
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- .NET 9 SDK
- Node.js 20+ and npm
- Angular CLI
- Microsoft SQL Server
- SQL Server Management Studio (SSMS)

### 1. Clone Repository

```bash
git clone https://github.com/FardinAhasanDev/IsDBCare_Hospital_Management_System_fullstack.git

cd IsDBCare_Hospital_Management_System_fullstack
```

### 2. Database Setup

1. Open SQL Server Management Studio.
2. Execute `HMS_Full_Database_And_StoredProcedures.sql`.
3. Execute `HMS_Bangladesh_Verified_Seed.sql`.

### 3. Configure & Run Backend

Navigate to:

```bash
cd Hospital_Management_API/Hospital_Management_API
```

Copy `appsettings.Example.json` to `appsettings.json` and configure your SQL Server connection string and JWT secret key.

Run the API:

```bash
dotnet restore
dotnet run --urls "http://localhost:5169"
```

**Swagger:** http://localhost:5169/swagger

### 4. Run Frontend

Open another terminal:

```bash
cd Hospital_Frontend

npm install
npm start
```

**Application:** http://localhost:4200

## 🔌 API Modules

| Controller | Main Capabilities |
|---|---|
| Auth | Login, Registration, JWT, Refresh Tokens |
| Department | Department and specialist management |
| Doctor | Doctor profiles and schedules |
| Patient | Registration and patient records |
| Appointment | Booking, queues, and visit status |
| MedicalRecord | Vitals, diagnoses, prescriptions |
| Lab | Test orders, results, PDF reports |
| Pharmacy | Medicines, stock, dispensing |
| Billing | Invoices, payments, revenue reports |
| Ward | Rooms, beds, admissions |
| Notification | User notifications |
| AuditLog | System activity tracking |

**API Base URL:** `http://localhost:5169/api`

## 🧠 Technical Highlights

- Hybrid Angular 21 + React 19 integration using `createRoot`.
- Signal-based state management with Angular Signals and computed state.
- EF Core + Dapper hybrid database architecture.
- JWT authentication with refresh token rotation.
- Concurrency-safe billing using SQL transactions and locking.
- Role-based authorization with 7 user roles.
- English / Bangla localization with Unicode support.
- Dynamic PDF report generation.
- Responsive dashboards with Chart.js analytics.
- Soft-delete architecture and audit logging.

## 🔐 Security

- JWT Bearer authentication and refresh token rotation.
- Role-based authorization across protected API endpoints.
- Secure configuration with secrets excluded from Git.
- Server-side billing validation and transaction protection.
- Soft-delete protection for important clinical records.

## 👨‍💻 Project Information

**Project:** IsDBCare Hospital Management System  
**Type:** Full-Stack Hospital & Diagnostic ERP  
**Purpose:** IsDB-BISEW Final Full-Stack Portfolio Project  
**Backend:** ASP.NET Core 9 Web API  
**Frontend:** Angular 21 + React 19  
**Database:** Microsoft SQL Server

---

⭐ If you find this project interesting, consider giving the repository a star!
