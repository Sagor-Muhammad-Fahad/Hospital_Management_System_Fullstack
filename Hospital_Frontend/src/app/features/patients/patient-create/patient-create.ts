import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import {
  BLOOD_GROUP_OPTIONS,
  CreatePatientDto,
  DIVISION_OPTIONS,
  GENDER_OPTIONS,
  PatientsService,
} from '../patients.service';

@Component({
  selector: 'app-patient-create',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ReactiveFormsModule, PageHeader],
  template: `
    <app-page-header
      title="New Patient Registration"
      subtitle="Register a new patient record for hospital consultation & appointment booking"
      icon="bi-person-plus-fill"
    >
      <div class="d-flex flex-wrap gap-2">
        @if (returnToAppointments()) {
          <button type="button" class="btn btn-outline-primary d-flex align-items-center gap-2" (click)="backToBooking()">
            <i class="bi bi-arrow-left"></i>
            <span>Back to Appointment Booking</span>
          </button>
        } @else {
          <a routerLink="/appointments/new" class="btn btn-outline-primary d-flex align-items-center gap-2">
            <i class="bi bi-calendar2-plus"></i>
            <span>Book an Appointment</span>
          </a>
        }
        @if (canViewPatientList()) {
          <a routerLink="/patients" class="btn btn-light border d-flex align-items-center gap-2">
            <i class="bi bi-people"></i>
            <span>Patient List</span>
          </a>
        }
      </div>
    </app-page-header>

    <div class="hms-card p-4 p-lg-5">
      <div class="teal-banner mb-4 p-3 rounded-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div class="d-flex align-items-center gap-2 text-white">
          <i class="bi bi-person-vcard-fill fs-5"></i>
          <strong>Patient Registration Form</strong>
        </div>
        <span class="badge bg-light text-dark">Fields marked with * are mandatory</span>
      </div>

      <form [formGroup]="patientForm" (ngSubmit)="savePatient(true)">
        <!-- SECTION 1: Identity & Personal Details -->
        <div class="form-section mb-4">
          <h6 class="text-primary fw-bold mb-3 d-flex align-items-center gap-2 border-bottom pb-2">
            <i class="bi bi-person-vcard"></i> Personal Information
          </h6>
          <div class="row g-3">
            <div class="col-md-3">
              <label class="form-label required">Patient Code (UHID)</label>
              <input
                type="text"
                class="form-control font-monospace bg-body-tertiary"
                formControlName="patientCode"
                readonly
              />
            </div>

            <div class="col-md-3">
              <label class="form-label required">First Name</label>
              <input
                type="text"
                class="form-control"
                formControlName="firstName"
                placeholder="e.g. Mohammad"
                [class.is-invalid]="isInvalid('firstName')"
              />
              <div class="invalid-feedback">First name is required.</div>
            </div>

            <div class="col-md-3">
              <label class="form-label required">Last Name</label>
              <input
                type="text"
                class="form-control"
                formControlName="lastName"
                placeholder="e.g. Rahman"
                [class.is-invalid]="isInvalid('lastName')"
              />
              <div class="invalid-feedback">Last name is required.</div>
            </div>

            <div class="col-md-3">
              <label class="form-label required">Gender</label>
              <select class="form-select" formControlName="gender" [class.is-invalid]="isInvalid('gender')">
                @for (g of genderOptions; track g.value) {
                  <option [ngValue]="g.value">{{ g.label }}</option>
                }
              </select>
            </div>

            <div class="col-md-3">
              <label class="form-label required">Date of Birth</label>
              <input
                type="date"
                class="form-control"
                formControlName="dateOfBirth"
                [max]="todayStr"
                (change)="onDobChange()"
                [class.is-invalid]="isInvalid('dateOfBirth')"
              />
              <div class="invalid-feedback">Date of birth is required.</div>
            </div>

            <div class="col-md-5">
              <label class="form-label">Age Calculator (Years - Months - Days)</label>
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

            <div class="col-md-4">
              <label class="form-label">Blood Group</label>
              <select class="form-select" formControlName="bloodGroup">
                <option [ngValue]="null">Select Blood Group</option>
                @for (b of bloodGroupOptions; track b.value) {
                  <option [ngValue]="b.value">{{ b.label }}</option>
                }
              </select>
            </div>

            <div class="col-md-3">
              <label class="form-label">First Name (Bangla)</label>
              <input type="text" class="form-control" formControlName="firstNameBangla" placeholder="যেমন: মোহাম্মদ" />
            </div>

            <div class="col-md-3">
              <label class="form-label">Last Name (Bangla)</label>
              <input type="text" class="form-control" formControlName="lastNameBangla" placeholder="যেমন: রহমান" />
            </div>

            <div class="col-md-3">
              <label class="form-label">NID Number</label>
              <input
                type="text"
                class="form-control font-monospace"
                formControlName="nidNumber"
                placeholder="10 or 17 digit NID"
              />
            </div>

            <div class="col-md-3">
              <label class="form-label">Marital Status</label>
              <select class="form-select" formControlName="maritalStatus">
                <option value="">Select Status</option>
                <option value="Single">Single</option>
                <option value="Married">Married</option>
                <option value="Divorced">Divorced</option>
                <option value="Widowed">Widowed</option>
              </select>
            </div>
          </div>
        </div>

        <!-- SECTION 2: Contact Details -->
        <div class="form-section mb-4">
          <h6 class="text-primary fw-bold mb-3 d-flex align-items-center gap-2 border-bottom pb-2">
            <i class="bi bi-telephone"></i> Contact Information
          </h6>
          <div class="row g-3">
            <div class="col-md-4">
              <label class="form-label required">Primary Mobile Number</label>
              <input
                type="tel"
                class="form-control"
                formControlName="phoneNumber"
                placeholder="01XXXXXXXXX"
                maxlength="11"
                [class.is-invalid]="isInvalid('phoneNumber')"
              />
              <div class="invalid-feedback">Valid 11-digit BD mobile number is required (e.g. 01712345678).</div>
            </div>

            <div class="col-md-4">
              <label class="form-label">Alternate Phone Number</label>
              <input type="tel" class="form-control" formControlName="alternatePhoneNumber" placeholder="Optional phone" />
            </div>

            <div class="col-md-4">
              <label class="form-label">Email Address</label>
              <input
                type="email"
                class="form-control"
                formControlName="email"
                placeholder="name@example.com"
                [class.is-invalid]="isInvalid('email')"
              />
              <div class="invalid-feedback">Please enter a valid email address.</div>
            </div>
          </div>
        </div>

        <!-- SECTION 3: Present Address -->
        <div class="form-section mb-4">
          <h6 class="text-primary fw-bold mb-3 d-flex align-items-center gap-2 border-bottom pb-2">
            <i class="bi bi-geo-alt"></i> Present Address
          </h6>
          <div class="row g-3">
            <div class="col-md-3">
              <label class="form-label required">Division / State</label>
              <select class="form-select" formControlName="presentDivision" [class.is-invalid]="isInvalid('presentDivision')">
                @for (d of divisionOptions; track d.value) {
                  <option [ngValue]="d.value">{{ d.label }}</option>
                }
              </select>
            </div>

            <div class="col-md-3">
              <label class="form-label required">District / City</label>
              <input
                type="text"
                class="form-control"
                formControlName="presentDistrict"
                placeholder="e.g. Dhaka"
                [class.is-invalid]="isInvalid('presentDistrict')"
              />
              <div class="invalid-feedback">District is required.</div>
            </div>

            <div class="col-md-3">
              <label class="form-label required">Upazila / Thana</label>
              <input
                type="text"
                class="form-control"
                formControlName="presentUpazila"
                placeholder="e.g. Dhanmondi"
                [class.is-invalid]="isInvalid('presentUpazila')"
              />
              <div class="invalid-feedback">Upazila is required.</div>
            </div>

            <div class="col-md-3">
              <label class="form-label required">Address Line</label>
              <input
                type="text"
                class="form-control"
                formControlName="presentAddressLine"
                placeholder="House, Road, Area"
                [class.is-invalid]="isInvalid('presentAddressLine')"
              />
              <div class="invalid-feedback">Address line is required.</div>
            </div>
          </div>
        </div>

        <!-- SECTION 4: Emergency Contact & Father / Guardian -->
        <div class="form-section mb-4">
          <h6 class="text-primary fw-bold mb-3 d-flex align-items-center gap-2 border-bottom pb-2">
            <i class="bi bi-shield-exclamation"></i> Father / Guardian & Emergency Contact
          </h6>
          <div class="row g-3">
            <div class="col-md-4">
              <label class="form-label required">Emergency / Father / Guardian Name</label>
              <input
                type="text"
                class="form-control"
                formControlName="emergencyContactName"
                placeholder="Full Name"
                [class.is-invalid]="isInvalid('emergencyContactName')"
              />
              <div class="invalid-feedback">Emergency contact name is required.</div>
            </div>

            <div class="col-md-4">
              <label class="form-label required">Relation</label>
              <input
                type="text"
                class="form-control"
                formControlName="emergencyContactRelation"
                placeholder="e.g. Father, Spouse, Brother"
                [class.is-invalid]="isInvalid('emergencyContactRelation')"
              />
              <div class="invalid-feedback">Relationship is required.</div>
            </div>

            <div class="col-md-4">
              <label class="form-label required">Emergency Contact Phone</label>
              <input
                type="tel"
                class="form-control"
                formControlName="emergencyContactPhone"
                placeholder="01XXXXXXXXX"
                maxlength="11"
                [class.is-invalid]="isInvalid('emergencyContactPhone')"
              />
              <div class="invalid-feedback">Emergency contact phone is required.</div>
            </div>
          </div>
        </div>

        <!-- SECTION 5: Medical History & Notes -->
        <div class="form-section mb-4">
          <h6 class="text-primary fw-bold mb-3 d-flex align-items-center gap-2 border-bottom pb-2">
            <i class="bi bi-heart-pulse"></i> Medical Alerts & History (Optional)
          </h6>
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label">Known Allergies</label>
              <textarea
                class="form-control"
                formControlName="allergies"
                rows="2"
                placeholder="e.g. Penicillin, Peanuts, Dust (or leave empty)"
              ></textarea>
            </div>

            <div class="col-md-6">
              <label class="form-label">Chronic Conditions</label>
              <textarea
                class="form-control"
                formControlName="chronicConditions"
                rows="2"
                placeholder="e.g. Diabetes, Hypertension, Asthma"
              ></textarea>
            </div>
          </div>
        </div>

        <!-- Form Actions -->
        <div class="d-flex flex-wrap justify-content-end gap-2 pt-3 border-top">
          <button type="button" class="btn btn-light border px-4" (click)="resetForm()" [disabled]="saving()">
            Reset
          </button>

          @if (canViewPatientList() && !returnToAppointments()) {
            <button
              type="button"
              class="btn btn-outline-primary px-4"
              (click)="savePatient(false)"
              [disabled]="saving()"
            >
              <i class="bi bi-check2 me-1"></i>Register & View List
            </button>
          }

          <button type="submit" class="btn btn-gradient px-4 d-flex align-items-center gap-2" [disabled]="saving()">
            @if (saving()) {
              <span class="spinner-border spinner-border-sm"></span>
              <span>Registering...</span>
            } @else {
              <i class="bi bi-calendar2-check-fill"></i>
              <span>Register Patient & Proceed to Book Appointment</span>
            }
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [
    `
      .teal-banner {
        background: linear-gradient(90deg, #0d9488 0%, #14b8a6 100%);
      }
      .required::after {
        content: ' *';
        color: #ef4444;
      }
      .form-section {
        background: var(--hms-surface-2);
        padding: 1.25rem;
        border-radius: var(--hms-radius-sm);
        border: 1px solid var(--hms-border);
      }
      @media (max-width: 575.98px) {
        .form-section {
          padding: 0.9rem;
        }
        form > .d-flex.justify-content-end > .btn {
          width: 100%;
          justify-content: center;
          white-space: normal;
          text-align: center;
        }
      }
    `,
  ],
})
export class PatientCreate implements OnInit {
  private readonly patientService = inject(PatientsService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly saving = signal(false);
  readonly todayStr = new Date().toISOString().split('T')[0];

  readonly ageYears = signal<number | null>(null);
  readonly ageMonths = signal<number | null>(null);
  readonly ageDays = signal<number | null>(null);

  readonly genderOptions = GENDER_OPTIONS;
  readonly bloodGroupOptions = BLOOD_GROUP_OPTIONS;
  readonly divisionOptions = DIVISION_OPTIONS;

  readonly canViewPatientList = computed(() =>
    this.auth.hasRole('Admin', 'Doctor', 'Receptionist', 'Nurse'),
  );
  readonly returnToAppointments = computed(
    () => this.route.snapshot.queryParamMap.get('returnTo') === 'appointments',
  );

  readonly patientForm: FormGroup = this.fb.group({
    patientCode: [`P-${Date.now().toString().slice(-6)}`, [Validators.required, Validators.maxLength(20)]],
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    firstNameBangla: [''],
    lastNameBangla: [''],
    dateOfBirth: ['', Validators.required],
    gender: [0, Validators.required],
    bloodGroup: [null],
    nidNumber: [''],
    birthCertificateNumber: [''],
    religion: [''],
    maritalStatus: [''],
    occupation: [''],
    phoneNumber: ['', [Validators.required, Validators.pattern(/^01[3-9]\d{8}$/)]],
    alternatePhoneNumber: [''],
    email: ['', [Validators.email]],
    presentDivision: [0, Validators.required],
    presentDistrict: ['Dhaka', Validators.required],
    presentUpazila: ['Dhanmondi', Validators.required],
    presentAddressLine: ['', Validators.required],
    emergencyContactName: ['', Validators.required],
    emergencyContactRelation: ['Family / Guardian', Validators.required],
    emergencyContactPhone: ['', [Validators.required, Validators.maxLength(15)]],
    allergies: [''],
    chronicConditions: [''],
  });

  ngOnInit(): void {
    this.resetForm();
  }

  isInvalid(controlName: string): boolean {
    const c = this.patientForm.get(controlName);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  onDobChange(): void {
    const dobStr = this.patientForm.get('dateOfBirth')?.value;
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
    this.patientForm.patchValue({ dateOfBirth: dt.toISOString().split('T')[0] }, { emitEvent: false });
  }

  resetForm(): void {
    this.patientForm.reset({
      patientCode: `P-${Date.now().toString().slice(-6)}`,
      firstName: '',
      lastName: '',
      firstNameBangla: '',
      lastNameBangla: '',
      dateOfBirth: '',
      gender: 0,
      bloodGroup: null,
      nidNumber: '',
      birthCertificateNumber: '',
      religion: '',
      maritalStatus: '',
      occupation: '',
      phoneNumber: '',
      alternatePhoneNumber: '',
      email: '',
      presentDivision: 0,
      presentDistrict: 'Dhaka',
      presentUpazila: 'Dhanmondi',
      presentAddressLine: '',
      emergencyContactName: '',
      emergencyContactRelation: 'Family / Guardian',
      emergencyContactPhone: '',
      allergies: '',
      chronicConditions: '',
    });
    this.ageYears.set(null);
    this.ageMonths.set(null);
    this.ageDays.set(null);
  }

  backToBooking(): void {
    const qp = this.route.snapshot.queryParamMap;
    this.router.navigate(['/appointments/new'], {
      queryParams: {
        doctorId: qp.get('doctorId') || undefined,
        departmentId: qp.get('departmentId') || undefined,
        date: qp.get('date') || undefined,
        time: qp.get('time') || undefined,
      },
    });
  }

  savePatient(proceedToBooking = true): void {
    if (this.patientForm.invalid) {
      this.patientForm.markAllAsTouched();
      this.toast.warning('Please complete all required fields correctly.');
      return;
    }

    this.saving.set(true);
    const formVal = this.patientForm.getRawValue();

    const dto: CreatePatientDto = {
      patientCode: formVal.patientCode,
      firstName: formVal.firstName.trim(),
      lastName: formVal.lastName.trim(),
      firstNameBangla: formVal.firstNameBangla || null,
      lastNameBangla: formVal.lastNameBangla || null,
      dateOfBirth: formVal.dateOfBirth,
      gender: Number(formVal.gender),
      bloodGroup: formVal.bloodGroup !== null && formVal.bloodGroup !== '' ? Number(formVal.bloodGroup) : null,
      nidNumber: formVal.nidNumber || null,
      birthCertificateNumber: formVal.birthCertificateNumber || null,
      religion: formVal.religion || null,
      maritalStatus: formVal.maritalStatus || null,
      occupation: formVal.occupation || null,
      phoneNumber: formVal.phoneNumber.trim(),
      alternatePhoneNumber: formVal.alternatePhoneNumber || null,
      email: formVal.email || null,
      presentDivision: Number(formVal.presentDivision),
      presentDistrict: formVal.presentDistrict.trim(),
      presentUpazila: formVal.presentUpazila.trim(),
      presentAddressLine: formVal.presentAddressLine.trim(),
      guardianName: formVal.emergencyContactName.trim(),
      guardianRelation: formVal.emergencyContactRelation.trim(),
      guardianPhone: formVal.emergencyContactPhone.trim(),
      emergencyContactName: formVal.emergencyContactName.trim(),
      emergencyContactRelation: formVal.emergencyContactRelation.trim(),
      emergencyContactPhone: formVal.emergencyContactPhone.trim(),
      allergies: formVal.allergies || null,
      chronicConditions: formVal.chronicConditions || null,
    };

    this.patientService.create(dto).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.toast.success(res?.message || 'Patient registered successfully!');
        const qp = this.route.snapshot.queryParamMap;

        if (proceedToBooking || !this.canViewPatientList()) {
          this.router.navigate(['/appointments/new'], {
            queryParams: {
              patientId: res.patientId,
              doctorId: qp.get('doctorId') || undefined,
              departmentId: qp.get('departmentId') || undefined,
              date: qp.get('date') || undefined,
              time: qp.get('time') || undefined,
            },
          });
        } else {
          this.router.navigate(['/patients']);
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.apiError(err);
      },
    });
  }
}
