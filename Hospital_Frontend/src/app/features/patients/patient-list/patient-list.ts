import { CommonModule, DatePipe } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { ageFrom, initials, toDateInput } from '../../../core/utils/helpers';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PaginatePipe, Pagination } from '../../../shared/components/pagination/pagination';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import {
  BLOOD_GROUP_OPTIONS,
  CreatePatientDto,
  DIVISION_OPTIONS,
  GENDER_OPTIONS,
  Patient,
  PatientsService,
  UpdatePatientDto,
  getBloodGroupLabel,
  getGenderLabel,
} from '../patients.service';

@Component({
  selector: 'app-patient-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    DatePipe,
    PageHeader,
    Pagination,
    PaginatePipe,
    Loader,
    EmptyState,
    StatusBadge,
  ],
  template: `
    <app-page-header title="Patients" subtitle="Manage hospital patients and registrations" icon="bi-people">
      @if (canManage()) {
        <a routerLink="/patients/new" class="btn btn-gradient d-flex align-items-center gap-2">
          <i class="bi bi-person-plus-fill"></i>
          <span>Add Patient</span>
        </a>
      }
    </app-page-header>

    <!-- Filter & Search Bar -->
    <div class="hms-card mb-4 p-3">
      <div class="row g-3 align-items-center">
        <div class="col-md-6 col-lg-5">
          <div class="input-group">
            <span class="input-group-text bg-transparent border-end-0 text-muted">
              <i class="bi bi-search"></i>
            </span>
            <input
              type="text"
              class="form-control border-start-0 ps-0"
              placeholder="Search by name, code, phone, NID..."
              [ngModel]="search()"
              (ngModelChange)="onSearchChange($event)"
            />
            @if (search()) {
              <button class="btn btn-outline-secondary border-start-0" type="button" (click)="onSearchChange('')">
                <i class="bi bi-x-lg"></i>
              </button>
            }
          </div>
        </div>

        <div class="col-md-6 col-lg-7 d-flex justify-content-md-end align-items-center gap-2 flex-wrap">
          <div class="btn-group btn-group-sm" role="group">
            <button
              type="button"
              class="btn"
              [class.btn-primary]="filterMode() === 'all'"
              [class.btn-outline-secondary]="filterMode() !== 'all'"
              (click)="setFilterMode('all')"
            >
              All ({{ patients().length }})
            </button>
            <button
              type="button"
              class="btn"
              [class.btn-primary]="filterMode() === 'recent'"
              [class.btn-outline-secondary]="filterMode() !== 'recent'"
              (click)="setFilterMode('recent')"
            >
              Recent (20)
            </button>
          </div>

          <button class="btn btn-sm btn-light border" (click)="loadPatients()" [disabled]="loading()" title="Refresh List">
            <i class="bi bi-arrow-clockwise" [class.spin-icon]="loading()"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- Patients Table Card -->
    <div class="hms-card">
      @if (loading()) {
        <app-loader [rows]="6" />
      } @else if (filtered().length === 0) {
        <app-empty-state
          icon="bi-people"
          title="No patients found"
          text="Try adjusting your search criteria or register a new patient."
        >
          @if (canManage() && !search()) {
            <a routerLink="/patients/new" class="btn btn-gradient mt-2">
              <i class="bi bi-person-plus-fill me-1"></i> Register First Patient
            </a>
          }
        </app-empty-state>
      } @else {
        <div class="table-wrap">
          <table class="table table-hms">
            <thead>
              <tr>
                <th>Code</th>
                <th>Patient Name</th>
                <th>Gender & Age</th>
                <th>Blood Group</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Registered</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (p of filtered() | paginate: page() : pageSize; track p.patientId) {
                <tr>
                  <td>
                    <a [routerLink]="['/patients', p.patientId]" class="badge badge-soft-primary text-decoration-none font-monospace fw-semibold">
                      {{ p.patientCode }}
                    </a>
                  </td>
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <div class="avatar avatar-sm">{{ initials(p.firstName + ' ' + p.lastName) }}</div>
                      <div>
                        <div class="cell-main">
                          <a [routerLink]="['/patients', p.patientId]" class="text-reset text-decoration-none hover-primary">
                            {{ p.firstName }} {{ p.lastName }}
                          </a>
                        </div>
                        @if (p.firstNameBangla || p.lastNameBangla) {
                          <div class="cell-sub text-muted">{{ p.firstNameBangla }} {{ p.lastNameBangla }}</div>
                        }
                      </div>
                    </div>
                  </td>
                  <td>
                    <span>{{ getGenderLabel(p.gender) }}</span>
                    @if (ageFrom(p.dateOfBirth); as age) {
                      <span class="text-muted-2 ms-1">({{ age }} yrs)</span>
                    }
                  </td>
                  <td>
                    @if (p.bloodGroup !== null && p.bloodGroup !== undefined) {
                      <span class="badge badge-soft-danger">{{ getBloodGroupLabel(p.bloodGroup) }}</span>
                    } @else {
                      <span class="text-muted">—</span>
                    }
                  </td>
                  <td>
                    <a [href]="'tel:' + p.phoneNumber" class="text-reset text-decoration-none">
                      <i class="bi bi-telephone text-muted me-1"></i>{{ p.phoneNumber }}
                    </a>
                  </td>
                  <td>
                    <app-status-badge [status]="p.isActive ?? true" />
                  </td>
                  <td class="text-muted-2">
                    {{ p.registeredAt | date: 'mediumDate' }}
                  </td>
                  <td class="text-end">
                    <div class="d-inline-flex gap-1">
                      <a
                        [routerLink]="['/patients', p.patientId]"
                        class="btn btn-icon btn-sm btn-soft-info"
                        title="View Patient Details"
                      >
                        <i class="bi bi-eye"></i>
                      </a>

                      @if (canEdit()) {
                        <button
                          type="button"
                          class="btn btn-icon btn-sm btn-soft-primary"
                          (click)="openEditModal(p)"
                          title="Edit Patient"
                        >
                          <i class="bi bi-pencil"></i>
                        </button>
                      }

                      @if (canDelete()) {
                        <button
                          type="button"
                          class="btn btn-icon btn-sm btn-soft-danger"
                          (click)="deletePatient(p)"
                          title="Delete Patient"
                        >
                          <i class="bi bi-trash3"></i>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <app-pagination [total]="filtered().length" [pageSize]="pageSize" [(page)]="page" />
      }
    </div>

    <!-- Bootstrap Modal for Create / Edit Patient -->
    <div class="modal fade" #modalRef tabindex="-1" aria-labelledby="patientModalTitle" aria-hidden="true">
      <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header bg-surface border-bottom">
            <h5 class="modal-title d-flex align-items-center gap-2" id="patientModalTitle">
              <span class="avatar avatar-sm bg-primary text-white">
                <i class="bi" [class.bi-person-plus]="!editingPatientId()" [class.bi-pencil]="editingPatientId()"></i>
              </span>
              <span>{{ editingPatientId() ? 'Edit Patient Information' : 'Register New Patient' }}</span>
            </h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>

          <div class="modal-body p-4">
            <form [formGroup]="patientForm" (ngSubmit)="savePatient()">
              <!-- SECTION 1: Identity & Personal Details -->
              <div class="form-section mb-4">
                <h6 class="text-primary fw-bold mb-3 d-flex align-items-center gap-2 border-bottom pb-2">
                  <i class="bi bi-person-vcard"></i> Personal Information
                </h6>
                <div class="row g-3">
                  <div class="col-md-3">
                    <label class="form-label required">Patient Code</label>
                    <input
                      type="text"
                      class="form-control font-monospace"
                      formControlName="patientCode"
                      [class.is-invalid]="isInvalid('patientCode')"
                      [readOnly]="!!editingPatientId()"
                    />
                    <div class="invalid-feedback">Patient Code is required.</div>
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
                    <label class="form-label required">Date of Birth</label>
                    <input
                      type="date"
                      class="form-control"
                      formControlName="dateOfBirth"
                      [class.is-invalid]="isInvalid('dateOfBirth')"
                    />
                    <div class="invalid-feedback">Date of birth is required.</div>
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
                    <label class="form-label required">Gender</label>
                    <select class="form-select" formControlName="gender" [class.is-invalid]="isInvalid('gender')">
                      @for (g of genderOptions; track g.value) {
                        <option [value]="g.value">{{ g.label }}</option>
                      }
                    </select>
                  </div>

                  <div class="col-md-3">
                    <label class="form-label">Blood Group</label>
                    <select class="form-select" formControlName="bloodGroup">
                      <option [ngValue]="null">Select Blood Group</option>
                      @for (b of bloodGroupOptions; track b.value) {
                        <option [value]="b.value">{{ b.label }}</option>
                      }
                    </select>
                  </div>

                  <div class="col-md-3">
                    <label class="form-label">NID Number</label>
                    <input
                      type="text"
                      class="form-control font-monospace"
                      formControlName="nidNumber"
                      placeholder="10 or 17 digit NID"
                      [readOnly]="!!editingPatientId()"
                    />
                  </div>

                  <div class="col-md-3">
                    <label class="form-label">Birth Certificate No</label>
                    <input
                      type="text"
                      class="form-control font-monospace"
                      formControlName="birthCertificateNumber"
                      placeholder="17 digit Birth Reg"
                      [readOnly]="!!editingPatientId()"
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

                  <div class="col-md-3">
                    <label class="form-label">Occupation</label>
                    <input type="text" class="form-control" formControlName="occupation" placeholder="e.g. Teacher, Engineer" />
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
                    <label class="form-label required">Primary Phone Number</label>
                    <input
                      type="tel"
                      class="form-control"
                      formControlName="phoneNumber"
                      placeholder="01XXXXXXXXX"
                      [class.is-invalid]="isInvalid('phoneNumber')"
                    />
                    <div class="invalid-feedback">Valid phone number required (11 digits, e.g. 01712345678).</div>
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
                    <label class="form-label required">Division</label>
                    <select class="form-select" formControlName="presentDivision" [class.is-invalid]="isInvalid('presentDivision')">
                      @for (d of divisionOptions; track d.value) {
                        <option [value]="d.value">{{ d.label }}</option>
                      }
                    </select>
                  </div>

                  <div class="col-md-3">
                    <label class="form-label required">District</label>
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

              <!-- SECTION 4: Permanent Address -->
              <div class="form-section mb-4">
                <div class="d-flex justify-content-between align-items-center border-bottom pb-2 mb-3">
                  <h6 class="text-primary fw-bold mb-0 d-flex align-items-center gap-2">
                    <i class="bi bi-house-door"></i> Permanent Address
                  </h6>
                  <button type="button" class="btn btn-sm btn-outline-primary" (click)="copyPresentToPermanent()">
                    <i class="bi bi-copy me-1"></i> Same as Present
                  </button>
                </div>
                <div class="row g-3">
                  <div class="col-md-3">
                    <label class="form-label">Division</label>
                    <select class="form-select" formControlName="permanentDivision">
                      <option [ngValue]="null">Select Division</option>
                      @for (d of divisionOptions; track d.value) {
                        <option [value]="d.value">{{ d.label }}</option>
                      }
                    </select>
                  </div>

                  <div class="col-md-3">
                    <label class="form-label">District</label>
                    <input type="text" class="form-control" formControlName="permanentDistrict" placeholder="District" />
                  </div>

                  <div class="col-md-3">
                    <label class="form-label">Upazila / Thana</label>
                    <input type="text" class="form-control" formControlName="permanentUpazila" placeholder="Upazila" />
                  </div>

                  <div class="col-md-3">
                    <label class="form-label">Address Line</label>
                    <input type="text" class="form-control" formControlName="permanentAddressLine" placeholder="Village/Road" />
                  </div>
                </div>
              </div>

              <!-- SECTION 5: Emergency & Guardian Contact -->
              <div class="form-section mb-4">
                <h6 class="text-primary fw-bold mb-3 d-flex align-items-center gap-2 border-bottom pb-2">
                  <i class="bi bi-shield-exclamation"></i> Emergency Contact & Guardian
                </h6>
                <div class="row g-3">
                  <div class="col-md-4">
                    <label class="form-label required">Emergency Contact Name</label>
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
                      placeholder="e.g. Spouse, Father, Brother"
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
                      [class.is-invalid]="isInvalid('emergencyContactPhone')"
                    />
                    <div class="invalid-feedback">Emergency contact phone is required.</div>
                  </div>

                  <div class="col-md-4">
                    <label class="form-label">Guardian Name (Optional)</label>
                    <input type="text" class="form-control" formControlName="guardianName" placeholder="For minors/dependents" />
                  </div>

                  <div class="col-md-4">
                    <label class="form-label">Guardian Relation</label>
                    <input type="text" class="form-control" formControlName="guardianRelation" placeholder="Relation" />
                  </div>

                  <div class="col-md-4">
                    <label class="form-label">Guardian Phone</label>
                    <input type="tel" class="form-control" formControlName="guardianPhone" placeholder="Phone number" />
                  </div>
                </div>
              </div>

              <!-- SECTION 6: Medical History & Notes -->
              <div class="form-section">
                <h6 class="text-primary fw-bold mb-3 d-flex align-items-center gap-2 border-bottom pb-2">
                  <i class="bi bi-heart-pulse"></i> Medical Alerts & History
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

              <div class="modal-footer px-0 pb-0 pt-4 mt-3 border-top">
                <button type="button" class="btn btn-light" data-bs-dismiss="modal" [disabled]="saving()">Cancel</button>
                <button type="submit" class="btn btn-gradient d-flex align-items-center gap-2" [disabled]="saving()">
                  @if (saving()) {
                    <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                    <span>Saving...</span>
                  } @else {
                    <i class="bi bi-check2-circle"></i>
                    <span>{{ editingPatientId() ? 'Update Patient' : 'Register Patient' }}</span>
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .spin-icon {
        animation: spin 0.8s linear infinite;
      }
      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
      .hover-primary:hover {
        color: var(--hms-primary) !important;
      }
      .required::after {
        content: ' *';
        color: #ef4444;
      }
      .form-section {
        background: var(--hms-surface-2);
        padding: 1.15rem;
        border-radius: var(--hms-radius-sm);
        border: 1px solid var(--hms-border);
      }
    `,
  ],
})
export class PatientList implements OnInit, AfterViewInit {
  private patientService = inject(PatientsService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  @ViewChild('modalRef') modalRef!: ElementRef;

  readonly patients = signal<Patient[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly search = signal('');
  readonly filterMode = signal<'all' | 'recent'>('all');
  readonly page = signal(1);
  readonly pageSize = 10;
  readonly editingPatientId = signal<number | null>(null);

  readonly genderOptions = GENDER_OPTIONS;
  readonly bloodGroupOptions = BLOOD_GROUP_OPTIONS;
  readonly divisionOptions = DIVISION_OPTIONS;
  readonly getGenderLabel = getGenderLabel;
  readonly getBloodGroupLabel = getBloodGroupLabel;
  readonly initials = initials;
  readonly ageFrom = ageFrom;

  readonly canManage = computed(() => this.auth.hasRole('Admin', 'Doctor', 'Receptionist'));
  readonly canEdit = computed(() => this.auth.hasRole('Admin', 'Receptionist'));
  readonly canDelete = computed(() => this.auth.hasRole('Admin'));

  readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const list = this.patients();
    if (!term) return list;

    return list.filter((p) => {
      const full = `${p.firstName} ${p.lastName}`.toLowerCase();
      const code = (p.patientCode || '').toLowerCase();
      const phone = (p.phoneNumber || '').toLowerCase();
      const nid = (p.nidNumber || '').toLowerCase();
      const dist = (p.presentDistrict || '').toLowerCase();
      const bn = `${p.firstNameBangla || ''} ${p.lastNameBangla || ''}`.toLowerCase();
      return (
        full.includes(term) ||
        code.includes(term) ||
        phone.includes(term) ||
        nid.includes(term) ||
        dist.includes(term) ||
        bn.includes(term)
      );
    });
  });

  readonly patientForm: FormGroup = this.fb.group({
    patientCode: ['', [Validators.required, Validators.maxLength(20)]],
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
    phoneNumber: ['', [Validators.required, Validators.maxLength(15)]],
    alternatePhoneNumber: [''],
    email: ['', [Validators.email]],
    presentDivision: [0, Validators.required],
    presentDistrict: ['', Validators.required],
    presentUpazila: ['', Validators.required],
    presentAddressLine: ['', Validators.required],
    permanentDivision: [null],
    permanentDistrict: [''],
    permanentUpazila: [''],
    permanentAddressLine: [''],
    guardianName: [''],
    guardianRelation: [''],
    guardianPhone: [''],
    emergencyContactName: ['', Validators.required],
    emergencyContactRelation: ['', Validators.required],
    emergencyContactPhone: ['', Validators.required],
    allergies: [''],
    chronicConditions: [''],
  });

  ngOnInit(): void {
    this.loadPatients();
  }

  ngAfterViewInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    if (qp.get('openNew') === '1' && this.canManage()) {
      this.router.navigate(['/patients/new'], { queryParamsHandling: 'preserve' });
    }
  }

  loadPatients(): void {
    this.loading.set(true);
    if (this.filterMode() === 'recent') {
      this.patientService.getRecent(20).subscribe({
        next: (res) => {
          this.patients.set(res || []);
          this.loading.set(false);
        },
        error: (err) => {
          this.toast.apiError(err);
          this.loading.set(false);
        },
      });
    } else {
      this.patientService.getAll().subscribe({
        next: (res) => {
          this.patients.set(res || []);
          this.loading.set(false);
        },
        error: (err) => {
          this.toast.apiError(err);
          this.loading.set(false);
        },
      });
    }
  }

  setFilterMode(mode: 'all' | 'recent'): void {
    if (this.filterMode() === mode) return;
    this.filterMode.set(mode);
    this.page.set(1);
    this.loadPatients();
  }

  onSearchChange(term: string): void {
    this.search.set(term);
    this.page.set(1);
  }

  isInvalid(controlName: string): boolean {
    const c = this.patientForm.get(controlName);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  openCreateModal(): void {
    this.editingPatientId.set(null);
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
      presentUpazila: '',
      presentAddressLine: '',
      permanentDivision: null,
      permanentDistrict: '',
      permanentUpazila: '',
      permanentAddressLine: '',
      guardianName: '',
      guardianRelation: '',
      guardianPhone: '',
      emergencyContactName: '',
      emergencyContactRelation: '',
      emergencyContactPhone: '',
      allergies: '',
      chronicConditions: '',
    });

    const el = this.modalRef.nativeElement;
    const modal = (window as any).bootstrap.Modal.getOrCreateInstance(el);
    modal.show();
  }

  openEditModal(patient: Patient): void {
    this.editingPatientId.set(patient.patientId);

    const resolveOptionValue = (val: unknown, opts: { value: number; label: string }[], fallback: number | null): any => {
      if (val === null || val === undefined || val === '') return fallback;
      const num = Number(val);
      if (!isNaN(num)) return num;
      const clean = String(val).trim().toLowerCase();
      const found = opts.find((o) => o.label.toLowerCase() === clean);
      return found ? found.value : fallback;
    };

    const bgVal = resolveOptionValue(patient.bloodGroup, this.bloodGroupOptions, null);
    const genVal = resolveOptionValue(patient.gender, this.genderOptions, 0);
    const pDivVal = resolveOptionValue(patient.presentDivision, this.divisionOptions, 0);
    const permDivVal = resolveOptionValue(patient.permanentDivision, this.divisionOptions, null);

    this.patientForm.reset({
      patientCode: patient.patientCode,
      firstName: patient.firstName,
      lastName: patient.lastName,
      firstNameBangla: patient.firstNameBangla || '',
      lastNameBangla: patient.lastNameBangla || '',
      dateOfBirth: toDateInput(patient.dateOfBirth),
      gender: genVal,
      bloodGroup: bgVal,
      nidNumber: patient.nidNumber || '',
      birthCertificateNumber: patient.birthCertificateNumber || '',
      religion: patient.religion || '',
      maritalStatus: patient.maritalStatus || '',
      occupation: patient.occupation || '',
      phoneNumber: patient.phoneNumber,
      alternatePhoneNumber: patient.alternatePhoneNumber || '',
      email: patient.email || '',
      presentDivision: pDivVal,
      presentDistrict: patient.presentDistrict,
      presentUpazila: patient.presentUpazila,
      presentAddressLine: patient.presentAddressLine,
      permanentDivision: permDivVal,
      permanentDistrict: patient.permanentDistrict || '',
      permanentUpazila: patient.permanentUpazila || '',
      permanentAddressLine: patient.permanentAddressLine || '',
      guardianName: patient.guardianName || '',
      guardianRelation: patient.guardianRelation || '',
      guardianPhone: patient.guardianPhone || '',
      emergencyContactName: patient.emergencyContactName,
      emergencyContactRelation: patient.emergencyContactRelation,
      emergencyContactPhone: patient.emergencyContactPhone,
      allergies: patient.allergies || '',
      chronicConditions: patient.chronicConditions || '',
    });

    const el = this.modalRef.nativeElement;
    const modal = (window as any).bootstrap.Modal.getOrCreateInstance(el);
    modal.show();
  }

  copyPresentToPermanent(): void {
    const raw = this.patientForm.getRawValue();
    this.patientForm.patchValue({
      permanentDivision: raw.presentDivision,
      permanentDistrict: raw.presentDistrict,
      permanentUpazila: raw.presentUpazila,
      permanentAddressLine: raw.presentAddressLine,
    });
  }

  savePatient(): void {
    if (this.patientForm.invalid) {
      this.patientForm.markAllAsTouched();
      this.toast.warning('Please complete all required fields correctly.');
      return;
    }

    this.saving.set(true);
    const formVal = this.patientForm.getRawValue();
    const editId = this.editingPatientId();

    if (editId) {
      const dto: UpdatePatientDto = {
        firstName: formVal.firstName,
        lastName: formVal.lastName,
        firstNameBangla: formVal.firstNameBangla || null,
        lastNameBangla: formVal.lastNameBangla || null,
        dateOfBirth: formVal.dateOfBirth,
        gender: Number(formVal.gender),
        bloodGroup: formVal.bloodGroup !== null && formVal.bloodGroup !== '' ? Number(formVal.bloodGroup) : null,
        religion: formVal.religion || null,
        maritalStatus: formVal.maritalStatus || null,
        occupation: formVal.occupation || null,
        phoneNumber: formVal.phoneNumber,
        alternatePhoneNumber: formVal.alternatePhoneNumber || null,
        email: formVal.email || null,
        presentDivision: Number(formVal.presentDivision),
        presentDistrict: formVal.presentDistrict,
        presentUpazila: formVal.presentUpazila,
        presentAddressLine: formVal.presentAddressLine,
        permanentDivision: formVal.permanentDivision !== null && formVal.permanentDivision !== '' ? Number(formVal.permanentDivision) : null,
        permanentDistrict: formVal.permanentDistrict || null,
        permanentUpazila: formVal.permanentUpazila || null,
        permanentAddressLine: formVal.permanentAddressLine || null,
        guardianName: formVal.guardianName || null,
        guardianRelation: formVal.guardianRelation || null,
        guardianPhone: formVal.guardianPhone || null,
        emergencyContactName: formVal.emergencyContactName,
        emergencyContactRelation: formVal.emergencyContactRelation,
        emergencyContactPhone: formVal.emergencyContactPhone,
        allergies: formVal.allergies || null,
        chronicConditions: formVal.chronicConditions || null,
      };

      this.patientService.update(editId, dto).subscribe({
        next: (res) => {
          this.saving.set(false);
          this.toast.success(res?.message || 'Patient updated successfully.');
          this.closeModal();
          this.loadPatients();
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.apiError(err);
        },
      });
    } else {
      const dto: CreatePatientDto = {
        patientCode: formVal.patientCode,
        firstName: formVal.firstName,
        lastName: formVal.lastName,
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
        phoneNumber: formVal.phoneNumber,
        alternatePhoneNumber: formVal.alternatePhoneNumber || null,
        email: formVal.email || null,
        presentDivision: Number(formVal.presentDivision),
        presentDistrict: formVal.presentDistrict,
        presentUpazila: formVal.presentUpazila,
        presentAddressLine: formVal.presentAddressLine,
        permanentDivision: formVal.permanentDivision !== null && formVal.permanentDivision !== '' ? Number(formVal.permanentDivision) : null,
        permanentDistrict: formVal.permanentDistrict || null,
        permanentUpazila: formVal.permanentUpazila || null,
        permanentAddressLine: formVal.permanentAddressLine || null,
        guardianName: formVal.guardianName || null,
        guardianRelation: formVal.guardianRelation || null,
        guardianPhone: formVal.guardianPhone || null,
        emergencyContactName: formVal.emergencyContactName,
        emergencyContactRelation: formVal.emergencyContactRelation,
        emergencyContactPhone: formVal.emergencyContactPhone,
        allergies: formVal.allergies || null,
        chronicConditions: formVal.chronicConditions || null,
      };

      this.patientService.create(dto).subscribe({
        next: (res) => {
          this.saving.set(false);
          this.toast.success(res?.message || 'Patient registered successfully.');
          this.closeModal();
          const qp = this.route.snapshot.queryParamMap;
          if (qp.get('returnTo') === 'appointments' && res?.patientId) {
            this.router.navigate(['/appointments/new'], {
              queryParams: {
                patientId: res.patientId,
                doctorId: qp.get('doctorId') || undefined,
                departmentId: qp.get('departmentId') || undefined,
                date: qp.get('date') || undefined,
                time: qp.get('time') || undefined,
              },
            });
            return;
          }
          this.loadPatients();
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.apiError(err);
        },
      });
    }
  }

  deletePatient(patient: Patient): void {
    this.confirm
      .confirm(`Are you sure you want to delete patient "${patient.firstName} ${patient.lastName}" (${patient.patientCode})?`)
      .subscribe((ok) => {
        if (!ok) return;
        this.patientService.delete(patient.patientId).subscribe({
          next: () => {
            this.toast.success('Patient deleted successfully.');
            this.loadPatients();
          },
          error: (err) => this.toast.apiError(err),
        });
      });
  }

  private closeModal(): void {
    if (this.modalRef?.nativeElement) {
      const modal = (window as any).bootstrap?.Modal?.getInstance(this.modalRef.nativeElement);
      modal?.hide();
    }
  }
}
