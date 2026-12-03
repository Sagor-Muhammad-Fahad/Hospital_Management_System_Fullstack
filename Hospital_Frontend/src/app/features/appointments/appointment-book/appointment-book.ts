import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { Department, DepartmentsService } from '../../departments/departments.service';
import { Doctor, DoctorsService } from '../../doctors/doctors.service';
import {
  CreatePatientDto,
  DIVISION_OPTIONS,
  GENDER_OPTIONS,
  Patient,
  PatientsService,
} from '../../patients/patients.service';
import { AppointmentsService } from '../appointments.service';

@Component({
  selector: 'app-appointment-book',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DatePipe, RouterLink, PageHeader],
  template: `
    <app-page-header
      title="Book an Appointment"
      subtitle="Select speciality, consultant doctor, and patient details to confirm appointment"
      icon="bi-calendar2-plus"
    >
      <div class="d-flex flex-wrap gap-2">
        <button
          type="button"
          class="btn btn-outline-primary d-flex align-items-center gap-2"
          (click)="goToNewPatientRegistrationPage()"
        >
          <i class="bi bi-person-plus-fill"></i>
          <span>New Patient Registration</span>
        </button>
        @if (canViewAppointmentList()) {
          <a routerLink="/appointments" class="btn btn-light border d-flex align-items-center gap-2">
            <i class="bi bi-list-ul"></i>
            <span>Appointment List</span>
          </a>
        }
      </div>
    </app-page-header>

    <div class="hms-card overflow-hidden border-0 shadow-sm">
      <div class="teal-top-strip"></div>

      @if (bookedSuccess(); as conf) {
        <!-- ==================== APPOINTMENT CONFIRMATION RECEIPT ==================== -->
        <div class="p-4 p-lg-5 text-center">
          <div class="success-badge-circle mx-auto mb-3">
            <i class="bi bi-check2-circle"></i>
          </div>
          <h3 class="fw-bold text-success mb-1">Appointment Booked Successfully!</h3>
          <p class="text-muted-2 mb-4">
            Your appointment has been registered in the system. Please present the Appointment Code at the reception desk.
          </p>

          <div class="receipt-box mx-auto p-4 rounded-4 text-start mb-4">
            <div class="row g-3">
              <div class="col-sm-6">
                <div class="small text-muted-2">Appointment Code</div>
                <div class="fw-bold font-monospace fs-5 text-primary">{{ conf.appointmentCode }}</div>
              </div>
              <div class="col-sm-6">
                <div class="small text-muted-2">Patient</div>
                <div class="fw-bold">{{ conf.patientName }}</div>
              </div>
              <div class="col-sm-6">
                <div class="small text-muted-2">Department / Speciality</div>
                <div class="fw-semibold">{{ conf.departmentName }}</div>
              </div>
              <div class="col-sm-6">
                <div class="small text-muted-2">Consultant Doctor</div>
                <div class="fw-semibold">{{ conf.doctorName }}</div>
              </div>
              <div class="col-sm-6">
                <div class="small text-muted-2">Date & Time</div>
                <div class="fw-semibold">{{ conf.appointmentDate | date: 'mediumDate' }} · {{ conf.appointmentTime }}</div>
              </div>
              <div class="col-sm-6">
                <div class="small text-muted-2">Consultation Fee</div>
                <div class="fw-bold text-success">৳{{ conf.consultationFee }}</div>
              </div>
            </div>
          </div>

          <div class="d-flex flex-wrap justify-content-center gap-3">
            <button type="button" class="btn btn-teal px-4" (click)="bookAnother()">
              <i class="bi bi-calendar2-plus me-2"></i>Book Another Appointment
            </button>
            <button type="button" class="btn btn-outline-primary px-4" (click)="goToNewPatientRegistrationPage()">
              <i class="bi bi-person-plus me-2"></i>Register New Patient
            </button>
            @if (canViewAppointmentList()) {
              <a routerLink="/appointments" class="btn btn-light border px-4">
                <i class="bi bi-list-ul me-2"></i>View Appointment List
              </a>
            } @else {
              <a routerLink="/home" class="btn btn-light border px-4">
                <i class="bi bi-house-door me-2"></i>Back to Homepage
              </a>
            }
          </div>
        </div>
      } @else if (bookingStep() === 1) {
        <!-- ==================== STEP 1: SELECT FACILITY, SPECIALITY, DOCTOR & DATE ==================== -->
        <div class="p-4 p-lg-5" [formGroup]="form">
          <div class="row g-4 align-items-center">
            <!-- Facility Name -->
            <div class="col-md-6">
              <div class="row align-items-center g-2">
                <label class="col-sm-4 col-form-label fw-semibold text-md-end">
                  Facility Name <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    type="text"
                    class="form-control bg-body-tertiary fw-semibold"
                    value="ISDBCARE GENERAL HOSPITAL"
                    readonly
                  />
                </div>
              </div>
            </div>

            <!-- Select Speciality (Department) -->
            <div class="col-md-6">
              <div class="row align-items-center g-2">
                <label class="col-sm-4 col-form-label fw-semibold text-md-end">
                  Select Speciality <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <select
                    class="form-select"
                    formControlName="departmentId"
                    (change)="onDepartmentSelect()"
                    [class.is-invalid]="step1Submitted() && !form.value.departmentId"
                  >
                    <option [ngValue]="null">--Select Speciality--</option>
                    @for (dept of departments(); track dept.departmentId) {
                      <option [ngValue]="dept.departmentId">{{ dept.departmentName }}</option>
                    }
                  </select>
                </div>
              </div>
            </div>

            <!-- Select Doctor -->
            <div class="col-md-6">
              <div class="row align-items-center g-2">
                <label class="col-sm-4 col-form-label fw-semibold text-md-end">
                  Select Doctor <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <select
                    class="form-select"
                    formControlName="doctorId"
                    (change)="onDoctorSelect()"
                    [class.is-invalid]="step1Submitted() && !form.value.doctorId"
                  >
                    <option [ngValue]="null">--Select Doctor--</option>
                    @for (doc of filteredDoctorsForStep1(); track doc.doctorId) {
                      <option [ngValue]="doc.doctorId">
                        {{ formatDoctorName(doc.firstName + ' ' + (doc.lastName || '')) }} ({{ doc.departmentName }})
                      </option>
                    }
                  </select>
                </div>
              </div>
            </div>

            <!-- Appointment Date -->
            <div class="col-md-6">
              <div class="row align-items-center g-2">
                <label class="col-sm-4 col-form-label fw-semibold text-md-end">
                  Appointment Date <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    type="date"
                    class="form-control"
                    formControlName="appointmentDate"
                    [min]="todayStr"
                    [class.is-invalid]="step1Submitted() && !form.value.appointmentDate"
                  />
                </div>
              </div>
            </div>

            <!-- Preferred Time -->
            <div class="col-md-6">
              <div class="row align-items-center g-2">
                <label class="col-sm-4 col-form-label fw-semibold text-md-end">
                  Appointment Time <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input type="time" class="form-control" formControlName="appointmentTime" />
                </div>
              </div>
            </div>

            <!-- Visit Type & Fee -->
            <div class="col-md-6">
              <div class="row align-items-center g-2">
                <label class="col-sm-4 col-form-label fw-semibold text-md-end">
                  Visit Type & Fee
                </label>
                <div class="col-sm-5">
                  <select class="form-select" formControlName="appointmentType" (change)="onDoctorSelect()">
                    <option [ngValue]="0">New Consultation</option>
                    <option [ngValue]="1">Follow-Up Visit</option>
                  </select>
                </div>
                <div class="col-sm-3">
                  <div class="input-group">
                    <span class="input-group-text">৳</span>
                    <input type="number" class="form-control fw-bold text-success" formControlName="consultationFee" readonly />
                  </div>
                </div>
              </div>
            </div>
          </div>

          @if (selectedDoctor(); as doc) {
            <div class="mt-4 p-3 rounded-3 border d-flex flex-wrap align-items-center justify-content-between gap-3" style="background: var(--hms-surface-2, #f8fafc);">
              <div class="d-flex align-items-center gap-3 min-w-0">
                <img
                  [src]="doctorAvatar(doc)"
                  (error)="onDoctorImgError($event, doc.gender)"
                  [alt]="formatDoctorName(doc.firstName + ' ' + (doc.lastName || ''))"
                  class="rounded-circle border shadow-sm flex-shrink-0"
                  style="width: 56px; height: 56px; object-fit: cover; background: #fff;"
                />
                <div class="min-w-0">
                  <div class="d-flex flex-wrap align-items-center gap-2">
                    <span class="fw-bold">{{ formatDoctorName(doc.firstName + ' ' + (doc.lastName || '')) }}</span>
                    @if (doc.departmentName) {
                      <span class="badge bg-primary-subtle text-primary rounded-pill">{{ doc.departmentName }}</span>
                    }
                  </div>
                  @if (doc.designation || doc.specialization) {
                    <div class="small text-muted-2 text-truncate">{{ doc.designation || doc.specialization }}</div>
                  }
                  @if (doc.qualification) {
                    <div class="small text-muted-2 text-truncate"><i class="bi bi-mortarboard me-1"></i>{{ doc.qualification }}</div>
                  }
                </div>
              </div>
              <div class="text-sm-end">
                <div class="small text-muted-2">Consultation Fee</div>
                <div class="fw-bold text-success fs-5">৳{{ form.value.consultationFee }}</div>
              </div>
            </div>
          }

          <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
            <button type="button" class="btn btn-teal-outline px-4" (click)="resetStep1()">
              Reset
            </button>
            <button type="button" class="btn btn-teal px-4" (click)="goToStep2()">
              Next <i class="bi bi-arrow-right ms-1"></i>
            </button>
          </div>
        </div>
      } @else {
        <!-- ==================== STEP 2: PATIENT DETAILS (OLD PATIENT vs NEW PATIENT) ==================== -->
        <div class="appt-summary-banner px-4 py-2 d-flex flex-wrap align-items-center gap-2">
          @if (selectedDoctor(); as doc) {
            <img
              [src]="doctorAvatar(doc)"
              (error)="onDoctorImgError($event, doc.gender)"
              [alt]="selectedDoctorDisplayName()"
              class="rounded-circle border border-2 border-white flex-shrink-0"
              style="width: 34px; height: 34px; object-fit: cover; background: #fff;"
            />
          }
          <div>
            Appointment for Speciality:
            <strong>{{ selectedDepartmentName() | uppercase }}</strong>
            &nbsp;·&nbsp; Doctor:
            <strong>{{ selectedDoctorDisplayName() }}</strong>
            on
            <strong>{{ form.value.appointmentDate | date: 'dd/MM/yyyy' }} {{ formatTimeDisplay(form.value.appointmentTime) }} ({{ form.value.appointmentDate | date: 'EEEE' }})</strong>
          </div>
        </div>

        <div class="patient-details-bar px-4 py-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <span class="fw-bold text-white">Patient Details</span>
          <div class="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              class="btn btn-sm mode-switch-btn"
              [class.active]="patientMode() === 'old'"
              (click)="setPatientMode('old')"
            >
              OLD Patient
            </button>
            <button
              type="button"
              class="btn btn-sm mode-switch-btn"
              [class.active]="patientMode() === 'new'"
              (click)="setPatientMode('new')"
            >
              NEW Patient
            </button>
            <button
              type="button"
              class="btn btn-sm btn-light fw-semibold text-teal-dark"
              (click)="goToNewPatientRegistrationPage()"
            >
              <i class="bi bi-person-plus-fill me-1"></i>New Patient Registration Page ↗
            </button>
          </div>
        </div>

        <div class="p-4 p-lg-5">
          @if (patientMode() === 'old') {
            <!-- ── OLD PATIENT (EXISTING) ── -->
            <div class="max-w-720 mx-auto" [formGroup]="form">
              <div class="row align-items-center g-3 mb-3">
                <div class="col-sm-4 text-sm-end">
                  <div class="d-inline-flex align-items-center gap-3">
                    <div class="form-check mb-0">
                      <input
                        class="form-check-input"
                        type="radio"
                        name="lookupType"
                        id="lookupMobile"
                        [checked]="lookupBy() === 'mobile'"
                        (change)="lookupBy.set('mobile')"
                      />
                      <label class="form-check-label fw-medium" for="lookupMobile">Mobile</label>
                    </div>
                    <div class="form-check mb-0">
                      <input
                        class="form-check-input"
                        type="radio"
                        name="lookupType"
                        id="lookupUhid"
                        [checked]="lookupBy() === 'uhid'"
                        (change)="lookupBy.set('uhid')"
                      />
                      <label class="form-check-label fw-medium" for="lookupUhid">UHID</label>
                    </div>
                  </div>
                </div>
                <div class="col-sm-6">
                  <input
                    type="text"
                    class="form-control"
                    [ngModel]="patientLookupTerm()"
                    (ngModelChange)="patientLookupTerm.set($event)"
                    [ngModelOptions]="{ standalone: true }"
                    [placeholder]="lookupBy() === 'mobile' ? 'Enter your mobile number' : 'Enter patient code / UHID'"
                    (keyup.enter)="searchOldPatient()"
                  />
                </div>
                <div class="col-sm-2">
                  <button type="button" class="btn btn-teal w-100" (click)="searchOldPatient()">
                    Go
                  </button>
                </div>
              </div>

              <!-- Patient Name Dropdown -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Patient Name <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <select
                    class="form-select"
                    formControlName="patientId"
                    [class.is-invalid]="inv('patientId')"
                  >
                    <option [ngValue]="null">Select patient for whom appointment is needed</option>
                    @for (p of filteredOldPatients(); track p.patientId) {
                      <option [ngValue]="p.patientId">
                        {{ cleanName(p.firstName + ' ' + (p.lastName || '')) }} ({{ p.patientCode }} - {{ p.phoneNumber }})
                      </option>
                    }
                  </select>
                  <div class="d-flex flex-wrap align-items-center justify-content-between mt-1 small">
                    <span class="text-muted-2">Need to register a new patient?</span>
                    <div class="d-flex gap-2">
                      <button type="button" class="btn btn-link btn-sm p-0 fw-semibold" (click)="setPatientMode('new')">
                        + Fill New Patient Here
                      </button>
                      <span class="text-muted">|</span>
                      <button type="button" class="btn btn-link btn-sm p-0 fw-semibold" (click)="goToNewPatientRegistrationPage()">
                        Go to New Patient Registration Page ↗
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Gender -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Gender <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input type="text" class="form-control bg-body-tertiary" [value]="selectedOldPatientGender()" readonly />
                </div>
              </div>

              <!-- Email / Phone -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Email Id / Mobile
                </label>
                <div class="col-sm-8">
                  <input type="text" class="form-control bg-body-tertiary" [value]="selectedOldPatientContact()" readonly />
                </div>
              </div>

              <!-- Reason for Visit -->
              <div class="row align-items-center g-3 mb-4">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Reason for Visit
                </label>
                <div class="col-sm-8">
                  <input
                    type="text"
                    class="form-control"
                    formControlName="reasonForVisit"
                    placeholder="Main symptoms or reason for visit (optional)"
                  />
                </div>
              </div>

              <div class="d-flex justify-content-center gap-2 pt-2">
                <button type="button" class="btn btn-teal-outline px-4" (click)="bookingStep.set(1)">
                  Back
                </button>
                <button type="button" class="btn btn-teal px-4" [disabled]="saving()" (click)="submitOldPatientBooking()">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                  Submit
                </button>
              </div>
            </div>
          } @else {
            <!-- ── NEW PATIENT INLINE REGISTRATION + BOOKING ── -->
            <div class="max-w-720 mx-auto" [formGroup]="newPatientForm">
              <!-- Title -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Title <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <select class="form-select" formControlName="title">
                    <option value="">[Select Title]</option>
                    <option value="Mr.">Mr.</option>
                    <option value="Mrs.">Mrs.</option>
                    <option value="Ms.">Ms.</option>
                    <option value="Master">Master</option>
                    <option value="Baby">Baby</option>
                    <option value="Dr.">Dr.</option>
                  </select>
                </div>
              </div>

              <!-- Patient Name -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Patient Name <span class="text-danger">*</span>
                </label>
                <div class="col-sm-4">
                  <input
                    type="text"
                    class="form-control"
                    formControlName="firstName"
                    placeholder="First Name *"
                    [class.is-invalid]="invNew('firstName')"
                  />
                </div>
                <div class="col-sm-4">
                  <input
                    type="text"
                    class="form-control"
                    formControlName="lastName"
                    placeholder="Last Name *"
                    [class.is-invalid]="invNew('lastName')"
                  />
                </div>
              </div>

              <!-- Father / Guardian Name -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Father / Guardian Name <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    type="text"
                    class="form-control"
                    formControlName="fatherOrGuardianName"
                    placeholder="Father, Spouse, or Guardian Full Name"
                    [class.is-invalid]="invNew('fatherOrGuardianName')"
                  />
                </div>
              </div>

              <!-- Gender -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Gender <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <select class="form-select" formControlName="gender" [class.is-invalid]="invNew('gender')">
                    @for (g of genderOptions; track g.value) {
                      <option [ngValue]="g.value">{{ g.label }}</option>
                    }
                  </select>
                </div>
              </div>

              <!-- DOB -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  DOB <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    type="date"
                    class="form-control"
                    formControlName="dateOfBirth"
                    [max]="todayStr"
                    (change)="onDobChange()"
                    [class.is-invalid]="invNew('dateOfBirth')"
                  />
                </div>
              </div>

              <!-- Age (Y-M-D) -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Age (Y-M-D)
                </label>
                <div class="col-sm-8">
                  <div class="row g-2">
                    <div class="col-4">
                      <input
                        type="number"
                        class="form-control"
                        placeholder="Years"
                        min="0"
                        max="130"
                        [ngModel]="ageYears()"
                        (ngModelChange)="ageYears.set($event); onAgeYmdChange()"
                        [ngModelOptions]="{ standalone: true }"
                      />
                    </div>
                    <div class="col-4">
                      <input
                        type="number"
                        class="form-control"
                        placeholder="Months"
                        min="0"
                        max="11"
                        [ngModel]="ageMonths()"
                        (ngModelChange)="ageMonths.set($event); onAgeYmdChange()"
                        [ngModelOptions]="{ standalone: true }"
                      />
                    </div>
                    <div class="col-4">
                      <input
                        type="number"
                        class="form-control"
                        placeholder="Days"
                        min="0"
                        max="31"
                        [ngModel]="ageDays()"
                        (ngModelChange)="ageDays.set($event); onAgeYmdChange()"
                        [ngModelOptions]="{ standalone: true }"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <!-- Mobile No -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Mobile No <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    type="tel"
                    class="form-control"
                    formControlName="phoneNumber"
                    placeholder="01XXXXXXXXX (11 digits)"
                    maxlength="11"
                    [class.is-invalid]="invNew('phoneNumber')"
                  />
                </div>
              </div>

              <!-- Email Id -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Email Id
                </label>
                <div class="col-sm-8">
                  <input
                    type="email"
                    class="form-control"
                    formControlName="email"
                    placeholder="name@example.com (optional)"
                  />
                </div>
              </div>

              <!-- Address -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Address <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <input
                    type="text"
                    class="form-control"
                    formControlName="presentAddressLine"
                    placeholder="House, Road, Village / Area"
                    [class.is-invalid]="invNew('presentAddressLine')"
                  />
                </div>
              </div>

              <!-- Country -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Country <span class="text-danger">*</span>
                </label>
                <div class="col-sm-8">
                  <select class="form-select" formControlName="country">
                    <option value="BANGLADESH">BANGLADESH</option>
                  </select>
                </div>
              </div>

              <!-- State / Division -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  State / Division
                </label>
                <div class="col-sm-8">
                  <select class="form-select" formControlName="presentDivision">
                    @for (d of divisionOptions; track d.value) {
                      <option [ngValue]="d.value">{{ d.label | uppercase }}</option>
                    }
                  </select>
                </div>
              </div>

              <!-- City / District & Upazila -->
              <div class="row align-items-center g-3 mb-3">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  City / District <span class="text-danger">*</span>
                </label>
                <div class="col-sm-4">
                  <input
                    type="text"
                    class="form-control"
                    formControlName="presentDistrict"
                    placeholder="District (e.g. Dhaka)"
                    [class.is-invalid]="invNew('presentDistrict')"
                  />
                </div>
                <div class="col-sm-4">
                  <input
                    type="text"
                    class="form-control"
                    formControlName="presentUpazila"
                    placeholder="Upazila / Thana *"
                    [class.is-invalid]="invNew('presentUpazila')"
                  />
                </div>
              </div>

              <!-- Reason for Visit -->
              <div class="row align-items-center g-3 mb-4">
                <label class="col-sm-4 col-form-label fw-semibold text-sm-end">
                  Reason for Visit
                </label>
                <div class="col-sm-8">
                  <input
                    type="text"
                    class="form-control"
                    formControlName="reasonForVisit"
                    placeholder="Symptoms or chief complaint (optional)"
                  />
                </div>
              </div>

              <div class="d-flex justify-content-center gap-2 pt-2">
                <button type="button" class="btn btn-teal-outline px-4" (click)="bookingStep.set(1)">
                  Back
                </button>
                <button type="button" class="btn btn-teal px-4" [disabled]="saving()" (click)="submitNewPatientAndBook()">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                  Submit
                </button>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .teal-top-strip {
        height: 14px;
        background: #1abc9c;
      }
      .appt-summary-banner {
        background: #17b8a6;
        color: #ffffff;
        font-size: 0.92rem;
        border-bottom: 3px solid #ffffff;
      }
      .patient-details-bar {
        background: #0d9488;
        color: #ffffff;
      }
      .mode-switch-btn {
        background: #334155;
        color: #f8fafc;
        border: 1px solid rgba(255, 255, 255, 0.25);
        font-weight: 600;
        padding: 0.25rem 0.9rem;
      }
      .mode-switch-btn.active,
      .mode-switch-btn:hover {
        background: #0f172a;
        color: #38bdf8;
        border-color: #38bdf8;
      }
      .text-teal-dark {
        color: #0f766e;
      }
      .btn-teal {
        background: #17b8a6;
        color: #ffffff;
        border: 1px solid #17b8a6;
        font-weight: 600;
      }
      .btn-teal:hover {
        background: #0d9488;
        color: #ffffff;
      }
      .btn-teal-outline {
        background: #0f9d94;
        color: #ffffff;
        border: 1px solid #0b8279;
        font-weight: 600;
      }
      .btn-teal-outline:hover {
        background: #0b8279;
        color: #ffffff;
      }
      .max-w-720 {
        max-width: 720px;
      }
      .success-badge-circle {
        width: 68px;
        height: 68px;
        border-radius: 50%;
        background: rgba(16, 185, 129, 0.14);
        color: #10b981;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 2.2rem;
      }
      .receipt-box {
        max-width: 640px;
        background: var(--hms-surface-2);
        border: 1px solid var(--hms-border);
      }
      @media (max-width: 575.98px) {
        .appt-summary-banner {
          font-size: 0.82rem;
          padding: 0.65rem 0.9rem !important;
          line-height: 1.45;
        }
        .patient-details-bar {
          padding: 0.65rem 0.9rem !important;
        }
        .patient-details-bar > div {
          width: 100%;
        }
        .patient-details-bar .btn {
          flex: 1 1 auto;
          justify-content: center;
          font-size: 0.78rem;
        }
      }
    `,
  ],
})
export class AppointmentBook implements OnInit {
  private readonly svc = inject(AppointmentsService);
  private readonly patientSvc = inject(PatientsService);
  private readonly doctorSvc = inject(DoctorsService);
  private readonly deptSvc = inject(DepartmentsService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly patients = signal<Patient[]>([]);
  readonly doctors = signal<Doctor[]>([]);
  readonly departments = signal<Department[]>([]);
  readonly saving = signal(false);

  readonly bookingStep = signal<1 | 2>(1);
  readonly step1Submitted = signal(false);
  readonly patientMode = signal<'old' | 'new'>('old');
  readonly lookupBy = signal<'mobile' | 'uhid'>('mobile');
  readonly patientLookupTerm = signal('');
  readonly todayStr = new Date().toISOString().split('T')[0];

  readonly ageYears = signal<number | null>(null);
  readonly ageMonths = signal<number | null>(null);
  readonly ageDays = signal<number | null>(null);

  readonly bookedSuccess = signal<{
    appointmentCode: string;
    patientName: string;
    doctorName: string;
    departmentName: string;
    appointmentDate: string;
    appointmentTime: string;
    consultationFee: number;
  } | null>(null);

  readonly genderOptions = GENDER_OPTIONS;
  readonly divisionOptions = DIVISION_OPTIONS;

  readonly canViewAppointmentList = computed(() =>
    this.auth.hasRole('Admin', 'Doctor', 'Receptionist', 'Nurse'),
  );
  readonly canViewPatientList = computed(() =>
    this.auth.hasRole('Admin', 'Doctor', 'Receptionist', 'Nurse'),
  );

  readonly form = this.fb.group({
    appointmentCode: [`APT-${Date.now().toString().slice(-6)}`, Validators.required],
    patientId: [null as number | null, Validators.required],
    doctorId: [null as number | null, Validators.required],
    departmentId: [null as number | null, Validators.required],
    appointmentDate: [this.todayStr, Validators.required],
    appointmentTime: ['10:00', Validators.required],
    appointmentType: [0],
    consultationFee: [500, [Validators.required, Validators.min(0)]],
    reasonForVisit: [''],
    notes: [''],
    generateToken: [true],
  });

  readonly newPatientForm = this.fb.group({
    title: ['Mr.'],
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    fatherOrGuardianName: ['', [Validators.required, Validators.maxLength(100)]],
    gender: [0, Validators.required],
    dateOfBirth: ['', Validators.required],
    phoneNumber: ['', [Validators.required, Validators.pattern(/^01[3-9]\d{8}$/)]],
    email: ['', [Validators.email]],
    presentAddressLine: ['', Validators.required],
    country: ['BANGLADESH'],
    presentDivision: [0, Validators.required],
    presentDistrict: ['Dhaka', Validators.required],
    presentUpazila: ['Dhanmondi', Validators.required],
    reasonForVisit: [''],
  });

  ngOnInit(): void {
    forkJoin({
      doctors: this.doctorSvc.getAll().pipe(catchError(() => of([]))),
      departments: this.deptSvc.getAll().pipe(catchError(() => of([]))),
      patients: this.canViewPatientList()
        ? this.patientSvc.getAll().pipe(catchError(() => of([])))
        : of([]),
    }).subscribe(({ doctors, departments, patients }) => {
      this.doctors.set(doctors ?? []);
      this.departments.set(departments ?? []);
      this.patients.set(patients ?? []);
      this.applyQueryParams();
    });
  }

  private applyQueryParams(): void {
    const qp = this.route.snapshot.queryParamMap;
    const docId = qp.get('doctorId') ? Number(qp.get('doctorId')) : null;
    const deptId = qp.get('departmentId') ? Number(qp.get('departmentId')) : null;
    const patId = qp.get('patientId') ? Number(qp.get('patientId')) : null;
    const date = qp.get('date') || this.todayStr;
    const time = qp.get('time') || '10:00';

    const doc = docId ? this.doctors().find((d) => d.doctorId === docId) : this.doctors()[0];
    const resolvedDeptId = deptId ?? doc?.departmentId ?? this.departments()[0]?.departmentId ?? null;

    this.form.patchValue({
      appointmentCode: `APT-${Date.now().toString().slice(-6)}`,
      doctorId: doc?.doctorId ?? null,
      departmentId: resolvedDeptId,
      appointmentDate: date,
      appointmentTime: time,
      consultationFee: doc?.consultationFee ?? 500,
    });

    if (patId) {
      // Load the newly registered patient by ID so User/Patient roles don't need full patient list access
      this.patientSvc
        .getById(patId)
        .pipe(catchError(() => of(null)))
        .subscribe((p) => {
          if (p) {
            const exists = this.patients().some((item) => item.patientId === p.patientId);
            if (!exists) {
              this.patients.update((list) => [p, ...list]);
            }
          }
          this.form.patchValue({ patientId: patId });
          this.patientMode.set('old');
          if (docId && resolvedDeptId) {
            this.bookingStep.set(2);
          }
        });
    }
  }

  filteredDoctorsForStep1(): Doctor[] {
    const deptId = Number(this.form.get('departmentId')?.value ?? 0);
    const all = this.doctors();
    return deptId > 0 ? all.filter((d) => d.departmentId === deptId) : all;
  }

  filteredOldPatients(): Patient[] {
    const term = this.patientLookupTerm().trim().toLowerCase();
    const list = this.patients();
    if (!term) return list;
    if (this.lookupBy() === 'mobile') {
      return list.filter((p) => (p.phoneNumber ?? '').toLowerCase().includes(term));
    }
    return list.filter(
      (p) =>
        (p.patientCode ?? '').toLowerCase().includes(term) ||
        `${p.firstName} ${p.lastName}`.toLowerCase().includes(term),
    );
  }

  searchOldPatient(): void {
    const term = this.patientLookupTerm().trim();
    if (!term) {
      this.toast.warning('Please enter a mobile number or UHID to search.');
      return;
    }

    this.patientSvc
      .search(term)
      .pipe(catchError(() => of([])))
      .subscribe((results) => {
        if (results && results.length > 0) {
          this.patients.set(results);
          this.form.patchValue({ patientId: results[0].patientId });
          this.toast.success(`Found ${results.length} matching patient(s).`);
        } else {
          this.toast.warning(
            'No existing patient found with that Mobile/UHID. Switch to "NEW Patient" or open the New Patient Registration Page.',
          );
        }
      });
  }

  selectedOldPatient(): Patient | undefined {
    const id = Number(this.form.get('patientId')?.value ?? 0);
    return this.patients().find((p) => p.patientId === id);
  }

  selectedOldPatientGender(): string {
    const p = this.selectedOldPatient();
    if (!p) return '';
    if (typeof p.gender === 'string' && isNaN(Number(p.gender))) return p.gender;
    const found = GENDER_OPTIONS.find((g) => g.value === Number(p.gender));
    return found ? found.label : 'Male';
  }

  selectedOldPatientContact(): string {
    const p = this.selectedOldPatient();
    if (!p) return '';
    return [p.phoneNumber, p.email].filter(Boolean).join(' · ');
  }

  selectedDepartmentName(): string {
    const id = Number(this.form.get('departmentId')?.value ?? 0);
    return this.departments().find((d) => d.departmentId === id)?.departmentName ?? 'General';
  }

  selectedDoctor(): Doctor | undefined {
    const id = Number(this.form.get('doctorId')?.value ?? 0);
    return this.doctors().find((doc) => doc.doctorId === id);
  }

  selectedDoctorDisplayName(): string {
    const d = this.selectedDoctor();
    return d ? this.formatDoctorName(`${d.firstName} ${d.lastName || ''}`) : '';
  }

  doctorAvatar(doc?: Doctor | null): string {
    return this.doctorSvc.avatarFor(doc);
  }

  onDoctorImgError(event: Event, gender?: string | number | null): void {
    this.doctorSvc.onImageError(event, gender);
  }

  formatTimeDisplay(t?: string | null): string {
    if (!t) return '10:00 AM';
    const parts = t.split(':');
    let h = parseInt(parts[0], 10);
    const m = parts[1] ?? '00';
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
  }

  inv(c: string): boolean {
    const f = this.form.get(c);
    return !!f && f.invalid && (f.touched || f.dirty);
  }

  invNew(c: string): boolean {
    const f = this.newPatientForm.get(c);
    return !!f && f.invalid && (f.touched || f.dirty);
  }

  cleanName(name?: string | null): string {
    if (!name) return '';
    return name.replace(/\s*-\s*$/, '').trim();
  }

  formatDoctorName(name?: string | null): string {
    const cleaned = this.cleanName(name);
    if (!cleaned) return '';
    return /^(dr\.|prof\.|assoc\.|asst\.)/i.test(cleaned) ? cleaned : `Dr. ${cleaned}`;
  }

  onDepartmentSelect(): void {
    const deptId = Number(this.form.get('departmentId')?.value ?? 0);
    const docs = this.doctors().filter((d) => d.departmentId === deptId);
    const currentDocId = Number(this.form.get('doctorId')?.value ?? 0);
    if (!docs.some((d) => d.doctorId === currentDocId)) {
      const firstDoc = docs[0] ?? null;
      this.form.patchValue({
        doctorId: firstDoc ? firstDoc.doctorId : null,
        consultationFee: firstDoc?.consultationFee ?? 500,
      });
    }
  }

  onDoctorSelect(): void {
    const docId = this.form.get('doctorId')?.value;
    const type = Number(this.form.get('appointmentType')?.value ?? 0);
    const doc = this.doctors().find((d) => d.doctorId === Number(docId));
    if (doc) {
      if (doc.departmentId) {
        this.form.patchValue({ departmentId: doc.departmentId });
      }
      const fee = type === 1 ? (doc.followUpFee ?? doc.consultationFee ?? 300) : (doc.consultationFee ?? 500);
      this.form.patchValue({ consultationFee: fee });
    }
  }

  resetStep1(): void {
    this.step1Submitted.set(false);
    this.form.patchValue({
      departmentId: null,
      doctorId: null,
      appointmentDate: this.todayStr,
      appointmentTime: '10:00',
      appointmentType: 0,
      consultationFee: 500,
    });
  }

  goToStep2(): void {
    this.step1Submitted.set(true);
    const v = this.form.getRawValue();
    if (!v.departmentId || !v.doctorId || !v.appointmentDate || !v.appointmentTime) {
      this.toast.warning('Please select Speciality, Doctor, and Appointment Date to proceed.');
      return;
    }
    this.bookingStep.set(2);
  }

  setPatientMode(mode: 'old' | 'new'): void {
    this.patientMode.set(mode);
  }

  goToNewPatientRegistrationPage(): void {
    const v = this.form.getRawValue();
    this.router.navigate(['/patients/new'], {
      queryParams: {
        returnTo: 'appointments',
        doctorId: v.doctorId || undefined,
        departmentId: v.departmentId || undefined,
        date: v.appointmentDate || undefined,
        time: v.appointmentTime || undefined,
      },
    });
  }

  onDobChange(): void {
    const dobStr = this.newPatientForm.get('dateOfBirth')?.value;
    if (!dobStr) return;
    const dob = new Date(dobStr);
    const now = new Date();
    let years = now.getFullYear() - dob.getFullYear();
    let months = now.getMonth() - dob.getMonth();
    let days = now.getDate() - dob.getDate();
    if (days < 0) {
      months--;
      days += 30;
    }
    if (months < 0) {
      years--;
      months += 12;
    }
    this.ageYears.set(Math.max(0, years));
    this.ageMonths.set(Math.max(0, months));
    this.ageDays.set(Math.max(0, days));
  }

  onAgeYmdChange(): void {
    const y = Number(this.ageYears() ?? 0);
    const m = Number(this.ageMonths() ?? 0);
    const d = Number(this.ageDays() ?? 0);
    const dt = new Date();
    dt.setFullYear(dt.getFullYear() - y);
    dt.setMonth(dt.getMonth() - m);
    dt.setDate(dt.getDate() - d);
    this.newPatientForm.patchValue({ dateOfBirth: dt.toISOString().split('T')[0] }, { emitEvent: false });
  }

  private formatTimeSpan(t: string): string {
    if (!t) return '10:00:00';
    return t.length === 5 ? `${t}:00` : t;
  }

  submitOldPatientBooking(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.warning('Please select a patient from the list.');
      return;
    }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const pat = this.selectedOldPatient();

    this.svc
      .create({
        appointmentCode: v.appointmentCode!,
        patientId: Number(v.patientId),
        doctorId: Number(v.doctorId),
        departmentId: Number(v.departmentId),
        scheduleId: null,
        appointmentDate: v.appointmentDate!,
        appointmentTime: this.formatTimeSpan(v.appointmentTime!),
        appointmentType: Number(v.appointmentType ?? 0),
        reasonForVisit: v.reasonForVisit || null,
        consultationFee: Number(v.consultationFee ?? 0),
        notes: v.notes || null,
        generateToken: true,
      })
      .subscribe({
        next: (res: any) => {
          this.saving.set(false);
          this.toast.success('Appointment booked successfully!');
          this.bookedSuccess.set({
            appointmentCode: res?.appointmentCode || v.appointmentCode!,
            patientName: pat ? this.cleanName(`${pat.firstName} ${pat.lastName || ''}`) : `Patient #${v.patientId}`,
            doctorName: this.selectedDoctorDisplayName(),
            departmentName: this.selectedDepartmentName(),
            appointmentDate: v.appointmentDate!,
            appointmentTime: this.formatTimeDisplay(v.appointmentTime),
            consultationFee: Number(v.consultationFee ?? 0),
          });
        },
        error: (e) => {
          this.toast.apiError(e);
          this.saving.set(false);
        },
      });
  }

  submitNewPatientAndBook(): void {
    if (this.newPatientForm.invalid) {
      this.newPatientForm.markAllAsTouched();
      this.toast.warning('Please complete all required New Patient fields.');
      return;
    }

    this.saving.set(true);
    const np = this.newPatientForm.getRawValue();
    const apptVal = this.form.getRawValue();

    const createPatientDto: CreatePatientDto = {
      patientCode: `P-${Date.now().toString().slice(-6)}`,
      firstName: np.firstName!.trim(),
      lastName: np.lastName!.trim(),
      dateOfBirth: np.dateOfBirth!,
      gender: Number(np.gender ?? 0),
      phoneNumber: np.phoneNumber!.trim(),
      email: np.email?.trim() || null,
      presentDivision: Number(np.presentDivision ?? 0),
      presentDistrict: np.presentDistrict!.trim(),
      presentUpazila: np.presentUpazila!.trim(),
      presentAddressLine: np.presentAddressLine!.trim(),
      guardianName: np.fatherOrGuardianName!.trim(),
      guardianRelation: 'Guardian',
      guardianPhone: np.phoneNumber!.trim(),
      emergencyContactName: np.fatherOrGuardianName!.trim(),
      emergencyContactRelation: 'Family / Guardian',
      emergencyContactPhone: np.phoneNumber!.trim(),
    };

    this.patientSvc.create(createPatientDto).subscribe({
      next: (patientRes) => {
        const newPatientId = patientRes.patientId;
        const apptCode = `APT-${Date.now().toString().slice(-6)}`;

        this.svc
          .create({
            appointmentCode: apptCode,
            patientId: newPatientId,
            doctorId: Number(apptVal.doctorId),
            departmentId: Number(apptVal.departmentId),
            scheduleId: null,
            appointmentDate: apptVal.appointmentDate!,
            appointmentTime: this.formatTimeSpan(apptVal.appointmentTime!),
            appointmentType: Number(apptVal.appointmentType ?? 0),
            reasonForVisit: np.reasonForVisit?.trim() || apptVal.reasonForVisit || null,
            consultationFee: Number(apptVal.consultationFee ?? 0),
            notes: apptVal.notes || null,
            generateToken: true,
          })
          .subscribe({
            next: (apptRes: any) => {
              this.saving.set(false);
              this.toast.success('New patient registered and appointment booked successfully!');
              this.bookedSuccess.set({
                appointmentCode: apptRes?.appointmentCode || apptCode,
                patientName: `${np.firstName} ${np.lastName}`,
                doctorName: this.selectedDoctorDisplayName(),
                departmentName: this.selectedDepartmentName(),
                appointmentDate: apptVal.appointmentDate!,
                appointmentTime: this.formatTimeDisplay(apptVal.appointmentTime),
                consultationFee: Number(apptVal.consultationFee ?? 0),
              });
            },
            error: (err) => {
              this.saving.set(false);
              this.toast.apiError(err);
            },
          });
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.apiError(err);
      },
    });
  }

  bookAnother(): void {
    this.bookedSuccess.set(null);
    this.bookingStep.set(1);
    this.form.patchValue({
      appointmentCode: `APT-${Date.now().toString().slice(-6)}`,
      reasonForVisit: '',
      notes: '',
    });
  }
}
