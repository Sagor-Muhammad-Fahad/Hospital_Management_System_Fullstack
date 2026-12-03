import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  MedicalRecordsService,
  MedicalRecord,
  PatientLookup,
  DoctorLookup,
  CreateMedicalRecordDto,
  CreateDiagnosisDto,
} from '../medical-records.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header';
import { PaginationComponent, PaginatePipe } from '../../../shared/components/pagination/pagination';
import { LoaderComponent } from '../../../shared/components/loader/loader';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state';
import { ModalComponent } from '../../../shared/components/modal/modal';

@Component({
  selector: 'app-medical-record-list',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    PageHeaderComponent,
    PaginationComponent,
    PaginatePipe,
    LoaderComponent,
    EmptyStateComponent,
    ModalComponent,
  ],
  template: `
    <app-page-header
      title="Medical Records"
      subtitle="Comprehensive patient visit histories, vitals, diagnoses, and prescriptions"
      icon="bi-file-earmark-medical"
    >
      @if (canCreateRecord()) {
        <button class="btn btn-gradient d-flex align-items-center gap-2" (click)="openCreateModal()">
          <i class="bi bi-plus-circle"></i>
          <span>New Medical Record</span>
        </button>
      }
    </app-page-header>

    <!-- Stat Summary Cards -->
    <div class="row g-3 mb-4">
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card stat-box border-0">
          <div class="card-body d-flex align-items-center gap-3">
            <div class="stat-icon-wrap bg-primary-subtle text-primary">
              <i class="bi bi-folder2-open"></i>
            </div>
            <div>
              <div class="text-muted small fw-medium">Total Records</div>
              <h3 class="fw-bold mb-0">{{ records().length }}</h3>
            </div>
          </div>
        </div>
      </div>
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card stat-box border-0">
          <div class="card-body d-flex align-items-center gap-3">
            <div class="stat-icon-wrap bg-success-subtle text-success">
              <i class="bi bi-calendar-check"></i>
            </div>
            <div>
              <div class="text-muted small fw-medium">Visits Today</div>
              <h3 class="fw-bold mb-0">{{ todaysCount() }}</h3>
            </div>
          </div>
        </div>
      </div>
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card stat-box border-0">
          <div class="card-body d-flex align-items-center gap-3">
            <div class="stat-icon-wrap bg-info-subtle text-info">
              <i class="bi bi-people"></i>
            </div>
            <div>
              <div class="text-muted small fw-medium">Patients Treated</div>
              <h3 class="fw-bold mb-0">{{ uniquePatientsCount() }}</h3>
            </div>
          </div>
        </div>
      </div>
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card stat-box border-0">
          <div class="card-body d-flex align-items-center gap-3">
            <div class="stat-icon-wrap bg-warning-subtle text-warning">
              <i class="bi bi-clock-history"></i>
            </div>
            <div>
              <div class="text-muted small fw-medium">Follow-ups Due</div>
              <h3 class="fw-bold mb-0">{{ followUpsCount() }}</h3>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Filters Bar -->
    <div class="card hms-card mb-4">
      <div class="card-body p-3">
        <div class="row g-2 align-items-end">
          <!-- Search box -->
          <div class="col-lg-3 col-md-6">
            <label class="form-label small fw-medium text-muted mb-1">Search</label>
            <div class="input-group input-group-sm">
              <span class="input-group-text bg-light border-end-0"><i class="bi bi-search"></i></span>
              <input
                type="text"
                class="form-control border-start-0 ps-0"
                placeholder="Search patient, complaint, notes..."
                [ngModel]="searchTerm()"
                (ngModelChange)="searchTerm.set($event); page.set(1)"
              />
            </div>
          </div>

          <!-- Doctor Filter -->
          <div class="col-lg-2 col-md-6">
            <label class="form-label small fw-medium text-muted mb-1">Doctor</label>
            <select
              class="form-select form-select-sm"
              [ngModel]="selectedDoctorId()"
              (ngModelChange)="selectedDoctorId.set($event); page.set(1)"
            >
              <option [value]="0">All Doctors</option>
              @for (doc of doctors(); track doc.doctorId) {
                <option [value]="doc.doctorId">{{ formatDocName(doc.firstName + ' ' + doc.lastName) }}</option>
              }
            </select>
          </div>

          <!-- Patient Filter -->
          <div class="col-lg-2 col-md-6">
            <label class="form-label small fw-medium text-muted mb-1">Patient</label>
            <select
              class="form-select form-select-sm"
              [ngModel]="selectedPatientId()"
              (ngModelChange)="selectedPatientId.set($event); page.set(1)"
            >
              <option [value]="0">All Patients</option>
              @for (pat of patients(); track pat.patientId) {
                <option [value]="pat.patientId">{{ cleanName(pat.firstName + ' ' + pat.lastName) }} ({{ pat.patientCode }})</option>
              }
            </select>
          </div>

          <!-- Date From -->
          <div class="col-lg-2 col-md-3 col-sm-6">
            <label class="form-label small fw-medium text-muted mb-1">From Date</label>
            <input
              type="date"
              class="form-control form-control-sm"
              [ngModel]="filterDateFrom()"
              (ngModelChange)="filterDateFrom.set($event); page.set(1)"
            />
          </div>

          <!-- Date To -->
          <div class="col-lg-2 col-md-3 col-sm-6">
            <label class="form-label small fw-medium text-muted mb-1">To Date</label>
            <input
              type="date"
              class="form-control form-control-sm"
              [ngModel]="filterDateTo()"
              (ngModelChange)="filterDateTo.set($event); page.set(1)"
            />
          </div>

          <!-- Reset Filter Button -->
          <div class="col-lg-1 col-md-6 text-end">
            <button class="btn btn-sm btn-outline-secondary w-100" title="Reset Filters" (click)="resetFilters()">
              <i class="bi bi-arrow-counterclockwise"></i> Reset
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Records Table Card -->
    <div class="card hms-card overflow-hidden">
      @if (loading()) {
        <app-loader />
      } @else if (filteredRecords().length === 0) {
        <app-empty-state
          icon="bi-file-earmark-medical"
          title="No Medical Records Found"
          text="No medical records match your selected filters. Create a new record or adjust search parameters."
        >
          @if (canCreateRecord()) {
            <button class="btn btn-gradient btn-sm mt-3" (click)="openCreateModal()">
              <i class="bi bi-plus-circle me-1"></i> Create Record
            </button>
          }
        </app-empty-state>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr class="text-uppercase small text-muted">
                <th class="ps-3" style="width: 80px;">Record #</th>
                <th>Visit Date</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Chief Complaint</th>
                <th>Vitals Summary</th>
                <th>BMI</th>
                <th>Follow-up</th>
                <th class="text-end pe-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (rec of filteredRecords() | paginate: page() : pageSize; track rec.recordId) {
                <tr>
                  <td class="ps-3 fw-semibold text-primary">
                    <a [routerLink]="['/medical-records', rec.recordId]" class="text-decoration-none">
                      #MR-{{ rec.recordId }}
                    </a>
                  </td>
                  <td>
                    <div class="fw-medium">{{ rec.visitDate | date: 'dd MMM yyyy' }}</div>
                    <small class="text-muted">{{ rec.visitDate | date: 'hh:mm a' }}</small>
                  </td>
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <div class="avatar-sm rounded-circle d-flex align-items-center justify-content-center bg-primary-subtle text-primary fw-bold" style="width:34px; height:34px; font-size:12px;">
                        {{ getPatientInitials(rec) }}
                      </div>
                      <div>
                        <div class="fw-semibold text-dark">{{ getPatientName(rec) }}</div>
                        <small class="text-muted">{{ getPatientCode(rec) }}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div class="fw-medium text-dark">{{ getDoctorName(rec) }}</div>
                    <small class="text-muted">{{ getDoctorSpecialization(rec) }}</small>
                  </td>
                  <td>
                    <div class="text-truncate" style="max-width: 220px;" [title]="rec.chiefComplaint">
                      {{ rec.chiefComplaint }}
                    </div>
                    @if (rec.clinicalNotes) {
                      <small class="text-muted text-truncate d-block" style="max-width: 220px;">
                        {{ rec.clinicalNotes }}
                      </small>
                    }
                  </td>
                  <td>
                    <div class="small">
                      @if (rec.bloodPressure) {
                        <span class="badge bg-light text-dark border me-1 mb-1">
                          <i class="bi bi-activity text-danger me-1"></i>{{ rec.bloodPressure }}
                        </span>
                      }
                      @if (rec.pulseRate) {
                        <span class="badge bg-light text-dark border me-1 mb-1">
                          <i class="bi bi-heart-pulse text-danger me-1"></i>{{ rec.pulseRate }} bpm
                        </span>
                      }
                      @if (rec.spO2) {
                        <span class="badge bg-light text-dark border me-1 mb-1" [class.border-danger]="rec.spO2 < 95">
                          <i class="bi bi-lungs text-primary me-1"></i>{{ rec.spO2 }}%
                        </span>
                      }
                      @if (!rec.bloodPressure && !rec.pulseRate && !rec.spO2) {
                        <span class="text-muted fst-italic">No vitals</span>
                      }
                    </div>
                  </td>
                  <td>
                    @if (calculateBmi(rec); as bmiVal) {
                      <span class="badge" [class]="getBmiBadgeClass(bmiVal)">
                        {{ bmiVal }} ({{ getBmiCategory(bmiVal) }})
                      </span>
                    } @else {
                      <span class="text-muted small">--</span>
                    }
                  </td>
                  <td>
                    @if (rec.followUpDate) {
                      <div class="small fw-medium">
                        <i class="bi bi-calendar2-event me-1 text-info"></i>
                        {{ rec.followUpDate | date: 'dd MMM yyyy' }}
                      </div>
                    } @else {
                      <span class="text-muted small">None</span>
                    }
                  </td>
                  <td class="text-end pe-3">
                    <div class="btn-group btn-group-sm">
                      <a
                        [routerLink]="['/medical-records', rec.recordId]"
                        class="btn btn-outline-primary"
                        title="View Full Record"
                      >
                        <i class="bi bi-eye"></i>
                      </a>
                      @if (canCreateRecord()) {
                        <button
                          type="button"
                          class="btn btn-outline-secondary"
                          title="Add Diagnosis"
                          (click)="openAddDiagnosisModal(rec)"
                        >
                          <i class="bi bi-clipboard-plus"></i>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <app-pagination
          [total]="filteredRecords().length"
          [pageSize]="pageSize"
          [(page)]="page"
        />
      }
    </div>

    <!-- Create Medical Record Modal -->
    <app-modal
      [open]="showCreateModal()"
      title="Create Medical Record"
      icon="bi-file-earmark-medical"
      size="lg"
      (closed)="showCreateModal.set(false)"
    >
      <form [formGroup]="createForm" (ngSubmit)="saveNewRecord()">
        <div class="row g-3">
          <!-- Patient -->
          <div class="col-md-6">
            <label class="form-label fw-medium small">Patient <span class="text-danger">*</span></label>
            <select class="form-select" formControlName="patientId">
              <option [ngValue]="null" disabled>Select Patient</option>
              @for (pat of patients(); track pat.patientId) {
                <option [ngValue]="pat.patientId">{{ cleanName(pat.firstName + ' ' + pat.lastName) }} ({{ pat.patientCode }})</option>
              }
            </select>
          </div>

          <!-- Doctor -->
          <div class="col-md-6">
            <label class="form-label fw-medium small">Doctor <span class="text-danger">*</span></label>
            <select class="form-select" formControlName="doctorId">
              <option [ngValue]="null" disabled>Select Doctor</option>
              @for (doc of doctors(); track doc.doctorId) {
                <option [ngValue]="doc.doctorId">{{ formatDocName(doc.firstName + ' ' + doc.lastName) }} ({{ doc.specialization || 'General' }})</option>
              }
            </select>
          </div>

          <!-- Visit Date -->
          <div class="col-md-6">
            <label class="form-label fw-medium small">Visit Date & Time</label>
            <input type="datetime-local" class="form-control" formControlName="visitDate" />
          </div>

          <!-- Follow up Date -->
          <div class="col-md-6">
            <label class="form-label fw-medium small">Follow-up Date</label>
            <input type="date" class="form-control" formControlName="followUpDate" />
          </div>

          <!-- Chief Complaint -->
          <div class="col-12">
            <label class="form-label fw-medium small">Chief Complaint <span class="text-danger">*</span></label>
            <input
              type="text"
              class="form-control"
              placeholder="e.g. Severe headache and high fever for 3 days"
              formControlName="chiefComplaint"
            />
          </div>

          <!-- History of Present Illness -->
          <div class="col-12">
            <label class="form-label fw-medium small">History of Present Illness</label>
            <textarea
              class="form-control"
              rows="2"
              placeholder="Detailed timeline, onset, triggers, prior treatments..."
              formControlName="historyOfPresentIllness"
            ></textarea>
          </div>

          <!-- Vitals Header -->
          <div class="col-12 pt-2">
            <h6 class="fw-bold mb-2 pb-1 border-bottom text-primary">
              <i class="bi bi-heart-pulse me-1"></i> Patient Vitals & Physical Measurements
            </h6>
          </div>

          <div class="col-md-3 col-6">
            <label class="form-label small">Height (cm)</label>
            <input type="number" step="0.1" class="form-control" placeholder="170" formControlName="heightCm" />
          </div>

          <div class="col-md-3 col-6">
            <label class="form-label small">Weight (kg)</label>
            <input type="number" step="0.1" class="form-control" placeholder="70" formControlName="weightKg" />
          </div>

          <div class="col-md-3 col-6">
            <label class="form-label small">Blood Pressure</label>
            <input type="text" class="form-control" placeholder="120/80" formControlName="bloodPressure" />
          </div>

          <div class="col-md-3 col-6">
            <label class="form-label small">Temperature (°C)</label>
            <input type="number" step="0.1" class="form-control" placeholder="37.0" formControlName="temperatureCelsius" />
          </div>

          <div class="col-md-3 col-6">
            <label class="form-label small">Pulse (bpm)</label>
            <input type="number" class="form-control" placeholder="72" formControlName="pulseRate" />
          </div>

          <div class="col-md-3 col-6">
            <label class="form-label small">Respiratory Rate</label>
            <input type="number" class="form-control" placeholder="16" formControlName="respiratoryRate" />
          </div>

          <div class="col-md-3 col-6">
            <label class="form-label small">SpO2 (%)</label>
            <input type="number" class="form-control" placeholder="98" formControlName="spO2" />
          </div>

          <div class="col-md-3 col-6">
            <label class="form-label small">Calculated BMI</label>
            <div class="form-control bg-light fw-bold text-center">
              {{ computedBmiDisplay() }}
            </div>
          </div>

          <!-- Clinical Notes -->
          <div class="col-12">
            <label class="form-label fw-medium small">Clinical Examination / Notes</label>
            <textarea
              class="form-control"
              rows="2"
              placeholder="Clinical examination findings, systemic reviews, treatment plan..."
              formControlName="clinicalNotes"
            ></textarea>
          </div>

          <!-- Initial Diagnosis Header -->
          <div class="col-12 pt-2">
            <h6 class="fw-bold mb-2 pb-1 border-bottom text-primary">
              <i class="bi bi-clipboard-pulse me-1"></i> Initial Diagnosis (Optional)
            </h6>
          </div>

          <div class="col-md-6">
            <label class="form-label small">Diagnosis Name</label>
            <input type="text" class="form-control" placeholder="e.g. Acute Viral Bronchitis" formControlName="diagnosisName" />
          </div>

          <div class="col-md-3">
            <label class="form-label small">ICD-10 Code</label>
            <input type="text" class="form-control" placeholder="e.g. J20.9" formControlName="icd10Code" />
          </div>

          <div class="col-md-3">
            <label class="form-label small">Type</label>
            <select class="form-select" formControlName="diagnosisType">
              <option value="Provisional">Provisional</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Primary">Primary</option>
              <option value="Secondary">Secondary</option>
            </select>
          </div>

          <div class="col-12">
            <label class="form-label small">Diagnosis Notes</label>
            <input type="text" class="form-control" placeholder="Diagnostic criteria or rationale..." formControlName="diagnosisNotes" />
          </div>
        </div>

        <div modal-footer>
          <button type="button" class="btn btn-outline-secondary" (click)="showCreateModal.set(false)">Cancel</button>
          <button type="submit" class="btn btn-gradient" [disabled]="createForm.invalid || isSaving()">
            @if (isSaving()) {
              <span class="spinner-border spinner-border-sm me-1"></span>
              Saving...
            } @else {
              <i class="bi bi-check2-circle me-1"></i> Save Medical Record
            }
          </button>
        </div>
      </form>
    </app-modal>

    <!-- Quick Add Diagnosis Modal -->
    <app-modal
      [open]="showDiagnosisModal()"
      title="Add Diagnosis"
      icon="bi-clipboard-plus"
      size="md"
      (closed)="showDiagnosisModal.set(false)"
    >
      @if (activeRecordForDiagnosis(); as targetRec) {
        <div class="mb-3 p-2 bg-light rounded small">
          <div><strong>Record:</strong> #MR-{{ targetRec.recordId }} ({{ targetRec.visitDate | date: 'dd MMM yyyy' }})</div>
          <div><strong>Patient:</strong> {{ getPatientName(targetRec) }}</div>
          <div><strong>Complaint:</strong> {{ targetRec.chiefComplaint }}</div>
        </div>

        <form [formGroup]="diagnosisForm" (ngSubmit)="saveDiagnosis()">
          <div class="row g-3">
            <div class="col-12">
              <label class="form-label small fw-medium">Diagnosis Name <span class="text-danger">*</span></label>
              <input type="text" class="form-control" placeholder="e.g. Essential Hypertension" formControlName="diagnosisName" />
            </div>

            <div class="col-md-6">
              <label class="form-label small fw-medium">ICD-10 Code</label>
              <input type="text" class="form-control" placeholder="e.g. I10" formControlName="icd10Code" />
            </div>

            <div class="col-md-6">
              <label class="form-label small fw-medium">Type</label>
              <select class="form-select" formControlName="diagnosisType">
                <option value="Confirmed">Confirmed</option>
                <option value="Provisional">Provisional</option>
                <option value="Primary">Primary</option>
                <option value="Secondary">Secondary</option>
              </select>
            </div>

            <div class="col-12">
              <label class="form-label small fw-medium">Notes</label>
              <textarea class="form-control" rows="2" placeholder="Clinical notes on diagnosis..." formControlName="notes"></textarea>
            </div>
          </div>

          <div modal-footer>
            <button type="button" class="btn btn-outline-secondary" (click)="showDiagnosisModal.set(false)">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="diagnosisForm.invalid || isSavingDiagnosis()">
              @if (isSavingDiagnosis()) {
                <span class="spinner-border spinner-border-sm me-1"></span>
                Saving...
              } @else {
                <i class="bi bi-save me-1"></i> Add Diagnosis
              }
            </button>
          </div>
        </form>
      }
    </app-modal>
  `,
  styles: [`
    .stat-box {
      border-radius: 14px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.04);
      transition: transform .2s ease;
    }
    .stat-box:hover {
      transform: translateY(-2px);
    }
    .stat-icon-wrap {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: grid;
      place-items: center;
      font-size: 1.35rem;
    }
  `],
})
export class MedicalRecordList implements OnInit {
  private service = inject(MedicalRecordsService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  readonly records = signal<MedicalRecord[]>([]);
  readonly patients = signal<PatientLookup[]>([]);
  readonly doctors = signal<DoctorLookup[]>([]);
  readonly loading = signal(false);
  readonly isSaving = signal(false);
  readonly isSavingDiagnosis = signal(false);

  // Filter signals
  readonly searchTerm = signal('');
  readonly selectedDoctorId = signal<number>(0);
  readonly selectedPatientId = signal<number>(0);
  readonly filterDateFrom = signal<string>('');
  readonly filterDateTo = signal<string>('');

  // Pagination
  readonly page = signal(1);
  readonly pageSize = 10;

  // Modals
  readonly showCreateModal = signal(false);
  readonly showDiagnosisModal = signal(false);
  readonly activeRecordForDiagnosis = signal<MedicalRecord | null>(null);

  // Quick lookup dictionaries
  private patientMap = new Map<number, PatientLookup>();
  private doctorMap = new Map<number, DoctorLookup>();

  createForm = this.fb.group({
    patientId: [null as number | null, Validators.required],
    doctorId: [null as number | null, Validators.required],
    visitDate: [new Date().toISOString().substring(0, 16)],
    followUpDate: [''],
    chiefComplaint: ['', Validators.required],
    historyOfPresentIllness: [''],
    heightCm: [null as number | null],
    weightKg: [null as number | null],
    bloodPressure: [''],
    temperatureCelsius: [null as number | null],
    pulseRate: [null as number | null],
    respiratoryRate: [null as number | null],
    spO2: [null as number | null],
    clinicalNotes: [''],
    diagnosisName: [''],
    icd10Code: [''],
    diagnosisType: ['Provisional'],
    diagnosisNotes: [''],
  });

  diagnosisForm = this.fb.group({
    diagnosisName: ['', Validators.required],
    icd10Code: [''],
    diagnosisType: ['Confirmed'],
    notes: [''],
  });

  readonly canCreateRecord = computed(() => {
    return this.auth.hasRole('Admin', 'Doctor');
  });

  readonly computedBmiDisplay = computed(() => {
    const h = this.createForm.get('heightCm')?.value;
    const w = this.createForm.get('weightKg')?.value;
    if (h && w && h > 0) {
      const hm = h / 100;
      const bmi = w / (hm * hm);
      return `${bmi.toFixed(1)} (${this.getBmiCategory(bmi)})`;
    }
    return '--';
  });

  readonly todaysCount = computed(() => {
    const today = new Date().toISOString().split('T')[0];
    return this.records().filter((r) => r.visitDate?.startsWith(today)).length;
  });

  readonly uniquePatientsCount = computed(() => {
    const set = new Set(this.records().map((r) => r.patientId));
    return set.size;
  });

  readonly followUpsCount = computed(() => {
    return this.records().filter((r) => !!r.followUpDate).length;
  });

  readonly filteredRecords = computed(() => {
    let list = this.records();
    const term = this.searchTerm().trim().toLowerCase();
    const docId = Number(this.selectedDoctorId());
    const patId = Number(this.selectedPatientId());
    const from = this.filterDateFrom();
    const to = this.filterDateTo();

    if (term) {
      list = list.filter((r) => {
        const patName = this.getPatientName(r).toLowerCase();
        const docName = this.getDoctorName(r).toLowerCase();
        const complaint = (r.chiefComplaint || '').toLowerCase();
        const notes = (r.clinicalNotes || '').toLowerCase();
        const code = (this.getPatientCode(r) || '').toLowerCase();
        return (
          patName.includes(term) ||
          docName.includes(term) ||
          complaint.includes(term) ||
          notes.includes(term) ||
          code.includes(term) ||
          String(r.recordId).includes(term)
        );
      });
    }

    if (docId > 0) {
      list = list.filter((r) => r.doctorId === docId);
    }

    if (patId > 0) {
      list = list.filter((r) => r.patientId === patId);
    }

    if (from) {
      list = list.filter((r) => r.visitDate && r.visitDate >= from);
    }

    if (to) {
      list = list.filter((r) => r.visitDate && r.visitDate.substring(0, 10) <= to);
    }

    return list;
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);

    this.service.getPatients().subscribe({
      next: (pts) => {
        this.patients.set(pts || []);
        this.patientMap.clear();
        pts?.forEach((p) => this.patientMap.set(p.patientId, p));
      },
    });

    this.service.getDoctors().subscribe({
      next: (docs) => {
        this.doctors.set(docs || []);
        this.doctorMap.clear();
        docs?.forEach((d) => this.doctorMap.set(d.doctorId, d));
      },
    });

    this.service.getAll().subscribe({
      next: (data) => { this.records.set(data || []); this.loading.set(false); },
      error: (err) => { this.toast.apiError(err); this.loading.set(false); },
    });
  }

  resetFilters(): void {
    this.searchTerm.set('');
    this.selectedDoctorId.set(0);
    this.selectedPatientId.set(0);
    this.filterDateFrom.set('');
    this.filterDateTo.set('');
    this.page.set(1);
  }

  cleanName(name?: string | null): string {
    if (!name) return '';
    return name.replace(/\s*-\s*$/, '').trim();
  }

  formatDocName(name?: string | null): string {
    const cleaned = this.cleanName(name);
    if (!cleaned) return '';
    return /^(dr\.|prof\.|assoc\.|asst\.)/i.test(cleaned) ? cleaned : `Dr. ${cleaned}`;
  }

  getPatientName(r: MedicalRecord): string {
    if (r.patientName) return this.cleanName(r.patientName);
    if (r.patient?.firstName) return this.cleanName(`${r.patient.firstName} ${r.patient.lastName || ''}`);
    const p = this.patientMap.get(r.patientId);
    return p ? this.cleanName(`${p.firstName} ${p.lastName}`) : `Patient #${r.patientId}`;
  }

  getPatientCode(r: MedicalRecord): string {
    if (r.patientCode) return r.patientCode;
    if (r.patient?.patientCode) return r.patient.patientCode;
    const p = this.patientMap.get(r.patientId);
    return p?.patientCode || '';
  }

  getPatientInitials(r: MedicalRecord): string {
    const name = this.getPatientName(r);
    const parts = name.split(' ').filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase() || 'PT';
  }

  getDoctorName(r: MedicalRecord): string {
    if (r.doctorName) return this.formatDocName(r.doctorName);
    if (r.doctor?.firstName) return this.formatDocName(`${r.doctor.firstName} ${r.doctor.lastName || ''}`);
    const d = this.doctorMap.get(r.doctorId);
    return d ? this.formatDocName(`${d.firstName} ${d.lastName}`) : `Doctor #${r.doctorId}`;
  }

  getDoctorSpecialization(r: MedicalRecord): string {
    if (r.specialization) return r.specialization;
    if (r.doctor?.specialization) return r.doctor.specialization;
    const d = this.doctorMap.get(r.doctorId);
    return d?.specialization || 'General Medicine';
  }

  calculateBmi(r: MedicalRecord): number | null {
    if (r.bmi) return Number(r.bmi);
    if (r.heightCm && r.weightKg && r.heightCm > 0) {
      const hm = r.heightCm / 100;
      return Number((r.weightKg / (hm * hm)).toFixed(1));
    }
    return null;
  }

  getBmiCategory(bmi: number): string {
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
  }

  getBmiBadgeClass(bmi: number): string {
    if (bmi < 18.5) return 'badge-soft-info text-info border border-info';
    if (bmi < 25) return 'badge-soft-success text-success border border-success';
    if (bmi < 30) return 'badge-soft-warning text-warning border border-warning';
    return 'badge-soft-danger text-danger border border-danger';
  }

  openCreateModal(): void {
    this.createForm.reset({
      patientId: null,
      doctorId: null,
      visitDate: new Date().toISOString().substring(0, 16),
      followUpDate: '',
      chiefComplaint: '',
      historyOfPresentIllness: '',
      heightCm: null,
      weightKg: null,
      bloodPressure: '',
      temperatureCelsius: null,
      pulseRate: null,
      respiratoryRate: null,
      spO2: null,
      clinicalNotes: '',
      diagnosisName: '',
      icd10Code: '',
      diagnosisType: 'Provisional',
      diagnosisNotes: '',
    });
    this.showCreateModal.set(true);
  }

  saveNewRecord(): void {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    const v = this.createForm.value;
    const dto: CreateMedicalRecordDto = {
      patientId: Number(v.patientId),
      doctorId: Number(v.doctorId),
      visitDate: v.visitDate ? new Date(v.visitDate).toISOString() : new Date().toISOString(),
      followUpDate: v.followUpDate ? new Date(v.followUpDate).toISOString() : null,
      chiefComplaint: v.chiefComplaint || '',
      historyOfPresentIllness: v.historyOfPresentIllness || null,
      heightCm: v.heightCm ? Number(v.heightCm) : null,
      weightKg: v.weightKg ? Number(v.weightKg) : null,
      bloodPressure: v.bloodPressure || null,
      temperatureCelsius: v.temperatureCelsius ? Number(v.temperatureCelsius) : null,
      pulseRate: v.pulseRate ? Number(v.pulseRate) : null,
      respiratoryRate: v.respiratoryRate ? Number(v.respiratoryRate) : null,
      spO2: v.spO2 ? Number(v.spO2) : null,
      clinicalNotes: v.clinicalNotes || null,
    };

    if (v.diagnosisName) {
      dto.diagnoses = [
        {
          diagnosisName: v.diagnosisName,
          icd10Code: v.icd10Code || null,
          diagnosisType: (v.diagnosisType as any) || 'Provisional',
          notes: v.diagnosisNotes || null,
        },
      ];
    }

    this.isSaving.set(true);
    this.service.create(dto).subscribe({
      next: (res) => {
        this.toast.success(res.message || 'Medical record created successfully.');
        this.isSaving.set(false);
        this.showCreateModal.set(false);
        this.loadData();
      },
      error: (err) => {
        this.toast.apiError(err);
        this.isSaving.set(false);
      },
    });
  }

  openAddDiagnosisModal(rec: MedicalRecord): void {
    this.activeRecordForDiagnosis.set(rec);
    this.diagnosisForm.reset({
      diagnosisName: '',
      icd10Code: '',
      diagnosisType: 'Confirmed',
      notes: '',
    });
    this.showDiagnosisModal.set(true);
  }

  saveDiagnosis(): void {
    const rec = this.activeRecordForDiagnosis();
    if (!rec || this.diagnosisForm.invalid) {
      this.diagnosisForm.markAllAsTouched();
      return;
    }

    const v = this.diagnosisForm.value;
    const dto: CreateDiagnosisDto = {
      diagnosisName: v.diagnosisName || '',
      icd10Code: v.icd10Code || null,
      diagnosisType: (v.diagnosisType as any) || 'Confirmed',
      notes: v.notes || null,
    };

    this.isSavingDiagnosis.set(true);
    this.service.addDiagnosis(rec.recordId, dto).subscribe({
      next: (res) => {
        this.toast.success(res.message || 'Diagnosis added successfully.');
        this.isSavingDiagnosis.set(false);
        this.showDiagnosisModal.set(false);
        this.loadData();
      },
      error: (err) => {
        this.toast.apiError(err);
        this.isSavingDiagnosis.set(false);
      },
    });
  }
}
