import { CommonModule, DatePipe } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PaginatePipe, Pagination } from '../../../shared/components/pagination/pagination';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { ActiveAllocation, AvailableBed, DoctorLookup, PatientLookup, WardService } from '../ward.service';

@Component({
  selector: 'app-admission-list',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, ReactiveFormsModule, RouterLink,
    PageHeader, Pagination, PaginatePipe, Loader, EmptyState, StatusBadge],
  template: `
    <app-page-header title="Inpatient Admissions" subtitle="Manage patient admissions and discharges" icon="bi-hospital">
      <a routerLink="/ward" class="btn btn-outline-secondary d-flex align-items-center gap-2">
        <i class="bi bi-hospital"></i><span>Rooms</span>
      </a>
      <a routerLink="/ward/beds" class="btn btn-outline-primary d-flex align-items-center gap-2">
        <i class="bi bi-grid-3x3-gap"></i><span>Beds</span>
      </a>
      @if (canAdmit()) {
        <button class="btn btn-gradient d-flex align-items-center gap-2" (click)="openAdmit()">
          <i class="bi bi-person-plus-fill"></i><span>Admit Patient</span>
        </button>
      }
    </app-page-header>

    <!-- Filter -->
    <div class="hms-card mb-4 p-3">
      <div class="row g-3 align-items-center">
        <div class="col-md-5">
          <div class="input-group">
            <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-muted"></i></span>
            <input type="text" class="form-control border-start-0 ps-0" placeholder="Search patient, bed, room..."
              [value]="search()" (input)="search.set($any($event.target).value)">
          </div>
        </div>
        <div class="col-md-4">
          <div class="btn-group btn-group-sm" role="group">
            <button type="button" class="btn"
              [class.btn-primary]="statusFilter() === 'Active'"
              [class.btn-outline-secondary]="statusFilter() !== 'Active'"
              (click)="statusFilter.set('Active')">Active</button>
            <button type="button" class="btn"
              [class.btn-secondary]="statusFilter() === 'Discharged'"
              [class.btn-outline-secondary]="statusFilter() !== 'Discharged'"
              (click)="statusFilter.set('Discharged')">Discharged</button>
            <button type="button" class="btn"
              [class.btn-dark]="statusFilter() === ''"
              [class.btn-outline-secondary]="statusFilter() !== ''"
              (click)="statusFilter.set('')">All</button>
          </div>
        </div>
        <div class="col-md-3 text-md-end"><small class="text-muted-2">{{ filtered().length }} admission(s)</small></div>
      </div>
    </div>

    <div class="hms-card">
      @if (loading()) {
        <app-loader [rows]="6" />
      } @else if (!filtered().length) {
        <app-empty-state icon="bi-hospital" title="No admissions found" text="Click 'Admit Patient' to assign an inpatient bed." />
      } @else {
        <div class="table-responsive">
          <table class="table hms-table mb-0 align-middle">
            <thead>
              <tr>
                <th>Patient</th><th>Bed / Room</th><th>Doctor</th>
                <th>Admitted</th><th>Expected Discharge</th><th>Status</th>
                @if (canAdmit()) { <th class="text-end">Actions</th> }
              </tr>
            </thead>
            <tbody>
              @for (a of filtered() | paginate: page() : pageSize; track a.allocationId) {
                <tr>
                  <td>
                    <div class="fw-medium">{{ cleanName(a.patientName) }}</div>
                    <div class="text-muted-2 small font-monospace">{{ a.patientCode }}</div>
                  </td>
                  <td class="text-muted-2 small">Bed {{ a.bedNumber }} / Room {{ a.roomNumber }}</td>
                  <td class="text-muted-2 small">{{ formatDoctorName(a.doctorName) || '—' }}</td>
                  <td class="small">{{ a.admissionDate | date:'mediumDate' }}</td>
                  <td class="small text-muted-2">{{ a.expectedDischargeDate ? (a.expectedDischargeDate | date:'mediumDate') : '—' }}</td>
                  <td><app-status-badge [status]="a.status" context="admission" /></td>
                  @if (canAdmit()) {
                    <td class="text-end">
                      @if (String(a.status).toLowerCase() === 'active') {
                        <button class="btn btn-sm btn-soft-warning" (click)="openDischarge(a)">
                          <i class="bi bi-box-arrow-right me-1"></i>Discharge
                        </button>
                      }
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [total]="filtered().length" [pageSize]="pageSize" [(page)]="page" />
      }
    </div>

    <!-- Admit Modal -->
    <div class="modal fade" #admitRef tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">Admit Patient to Ward / Bed</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4">
            <form [formGroup]="admitForm" (ngSubmit)="saveAdmit()">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label fw-medium">Patient <span class="text-danger">*</span></label>
                  <select class="form-select hms-input" formControlName="patientId" [class.is-invalid]="admitInv('patientId')">
                    <option [ngValue]="null" disabled>— Select Patient —</option>
                    @for (p of patients(); track p.patientId) {
                      <option [ngValue]="p.patientId">{{ cleanName(p.firstName + ' ' + p.lastName) }} ({{ p.patientCode }})</option>
                    }
                  </select>
                  <div class="invalid-feedback">Please select a patient.</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Available Bed <span class="text-danger">*</span></label>
                  <select class="form-select hms-input" formControlName="bedId" [class.is-invalid]="admitInv('bedId')">
                    <option [ngValue]="null" disabled>— Select Available Bed —</option>
                    @for (b of availableBeds(); track b.bedId) {
                      <option [ngValue]="b.bedId">Bed {{ b.bedNumber }} — Room {{ b.roomNumber }} ({{ b.roomType }})</option>
                    }
                  </select>
                  <div class="invalid-feedback">Please select an available bed.</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Admitting Doctor</label>
                  <select class="form-select hms-input" formControlName="admittedByDoctorId">
                    <option [ngValue]="null">— Optional —</option>
                    @for (d of doctors(); track d.doctorId) {
                      <option [ngValue]="d.doctorId">{{ formatDoctorName(d.firstName + ' ' + d.lastName) }}</option>
                    }
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Expected Discharge Date</label>
                  <input type="date" class="form-control hms-input" formControlName="expectedDischargeDate">
                </div>
                <div class="col-12">
                  <label class="form-label fw-medium">Admission Reason / Diagnosis <span class="text-danger">*</span></label>
                  <textarea class="form-control hms-input" formControlName="admissionReason" rows="2"
                    placeholder="Reason for inpatient admission..." [class.is-invalid]="admitInv('admissionReason')"></textarea>
                  <div class="invalid-feedback">Admission reason is required.</div>
                </div>
              </div>
              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-gradient" [disabled]="saving()">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> } Admit Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Discharge Modal -->
    <div class="modal fade" #dischargeRef tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">Discharge Patient</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4">
            <p class="text-muted-2 mb-3 small">Patient: <strong>{{ cleanName(dischargeTarget()?.patientName) }}</strong></p>
            <label class="form-label fw-medium">Discharge Reason / Summary</label>
            <textarea class="form-control hms-input" rows="3" [(ngModel)]="dischargeReason"
              placeholder="Clinical summary, discharge notes..."></textarea>
            <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
              <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
              <button class="btn btn-warning" (click)="saveDischarge()" [disabled]="saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                <i class="bi bi-box-arrow-right me-1"></i>Confirm Discharge
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AdmissionList implements OnInit {
  private svc = inject(WardService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  @ViewChild('admitRef') admitRef!: ElementRef;
  @ViewChild('dischargeRef') dischargeRef!: ElementRef;

  readonly String = String;
  admissions = signal<ActiveAllocation[]>([]);
  patients = signal<PatientLookup[]>([]);
  availableBeds = signal<AvailableBed[]>([]);
  doctors = signal<DoctorLookup[]>([]);
  loading = signal(true);
  saving = signal(false);
  search = signal('');
  statusFilter = signal('Active');
  page = signal(1);
  pageSize = 10;
  dischargeTarget = signal<ActiveAllocation | null>(null);
  dischargeReason = '';

  canAdmit = computed(() => this.auth.hasRole('Admin', 'Doctor', 'Nurse', 'Receptionist'));

  cleanName(name?: string | null): string {
    if (!name) return '';
    return name.replace(/\s*-\s*$/, '').trim();
  }

  formatDoctorName(name?: string | null): string {
    const cleaned = this.cleanName(name);
    if (!cleaned) return '';
    return /^(dr\.|prof\.|assoc\.|asst\.)/i.test(cleaned) ? cleaned : `Dr. ${cleaned}`;
  }

  filtered = computed(() => {
    const t = this.search().toLowerCase();
    const s = this.statusFilter();
    return this.admissions().filter((a: ActiveAllocation) =>
      (!t || `${this.cleanName(a.patientName)} ${a.patientCode ?? ''} ${a.bedNumber} ${a.roomNumber}`.toLowerCase().includes(t)) &&
      (!s || String(a.status).toLowerCase() === s.toLowerCase())
    );
  });

  admitForm = this.fb.group({
    patientId: [null as number | null, Validators.required],
    bedId: [null as number | null, Validators.required],
    admittedByDoctorId: [null as number | null],
    expectedDischargeDate: [null as string | null],
    admissionReason: ['', Validators.required],
  });

  admitInv(c: string) {
    const ctrl = this.admitForm.get(c);
    return ctrl?.invalid && (ctrl.touched || ctrl.dirty);
  }

  ngOnInit() {
    this.load();
    this.svc.getPatients().subscribe({ next: p => this.patients.set(p ?? []), error: () => {} });
    this.svc.getDoctors().subscribe({ next: d => this.doctors.set(d ?? []), error: () => {} });
  }

  load() {
    this.loading.set(true);
    this.svc.getActiveAllocations().subscribe({
      next: (a: ActiveAllocation[]) => { this.admissions.set(a ?? []); this.loading.set(false); },
      error: (e: any) => { this.toast.apiError(e); this.loading.set(false); },
    });
    this.svc.getAvailableBeds().subscribe({
      next: (b: AvailableBed[]) => this.availableBeds.set(b ?? []),
      error: () => {},
    });
  }

  openAdmit() {
    this.svc.getAvailableBeds().subscribe({ next: b => this.availableBeds.set(b ?? []), error: () => {} });
    this.admitForm.reset({
      patientId: this.patients()[0]?.patientId ?? null,
      bedId: this.availableBeds()[0]?.bedId ?? null,
      admittedByDoctorId: this.doctors()[0]?.doctorId ?? null,
      expectedDischargeDate: null,
      admissionReason: '',
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.admitRef.nativeElement).show();
  }

  saveAdmit() {
    if (this.admitForm.invalid) { this.admitForm.markAllAsTouched(); return; }
    this.saving.set(true);
    const v = this.admitForm.getRawValue();
    this.svc.createAllocation({
      patientId: Number(v.patientId),
      bedId: Number(v.bedId),
      admittedByDoctorId: v.admittedByDoctorId ? Number(v.admittedByDoctorId) : null,
      expectedDischargeDate: v.expectedDischargeDate || null,
      admissionReason: v.admissionReason ?? '',
    }).subscribe({
      next: () => {
        this.toast.success('Patient admitted.');
        this.saving.set(false);
        (window as any).bootstrap.Modal.getOrCreateInstance(this.admitRef.nativeElement).hide();
        this.load();
      },
      error: (e: any) => { this.toast.apiError(e); this.saving.set(false); },
    });
  }

  openDischarge(a: ActiveAllocation) {
    this.dischargeTarget.set(a);
    this.dischargeReason = '';
    (window as any).bootstrap.Modal.getOrCreateInstance(this.dischargeRef.nativeElement).show();
  }

  saveDischarge() {
    const target = this.dischargeTarget();
    if (!target) return;
    this.saving.set(true);
    this.svc.dischargePatient(target.allocationId, { dischargeReason: this.dischargeReason }).subscribe({
      next: () => {
        this.toast.success('Patient discharged.');
        this.saving.set(false);
        (window as any).bootstrap.Modal.getOrCreateInstance(this.dischargeRef.nativeElement).hide();
        this.load();
      },
      error: (e: any) => { this.toast.apiError(e); this.saving.set(false); },
    });
  }
}
