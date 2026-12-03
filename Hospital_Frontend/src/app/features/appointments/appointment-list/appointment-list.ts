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
import { Doctor, DoctorsService } from '../../doctors/doctors.service';
import {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_TYPE_LABELS,
  Appointment,
  AppointmentsService,
} from '../appointments.service';

@Component({
  selector: 'app-appointment-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    DatePipe,
    RouterLink,
    PageHeader,
    Pagination,
    PaginatePipe,
    Loader,
    EmptyState,
    StatusBadge,
  ],
  template: `
    <app-page-header
      title="Appointments"
      subtitle="Manage patient appointments & tokens"
      icon="bi-calendar2-check">
      @if (canCreate()) {
        <a routerLink="/appointments/new" class="btn btn-gradient d-flex align-items-center gap-2">
          <i class="bi bi-calendar2-plus"></i><span>Book an Appointment</span>
        </a>
      }
    </app-page-header>

    <!-- Filters -->
    <div class="hms-card mb-4 p-3">
      <div class="row g-3">
        <div class="col-md-4">
          <div class="input-group">
            <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-muted"></i></span>
            <input type="text" class="form-control border-start-0 ps-0" placeholder="Search patient, doctor, code..."
              [value]="search()" (input)="setSearch($any($event.target).value)">
          </div>
        </div>
        <div class="col-md-3">
          <input type="date" class="form-control hms-input" [value]="dateFilter()"
            (change)="setDate($any($event.target).value)" title="Filter by date">
        </div>
        <div class="col-md-3">
          <select class="form-select hms-input" [value]="statusFilter()" (change)="setStatus($any($event.target).value)">
            <option value="">All Statuses</option>
            @for (s of statusOptions; track s.value) {
              <option [value]="s.label">{{ s.label }}</option>
            }
          </select>
        </div>
        <div class="col-md-2 d-flex gap-2">
          <button class="btn btn-sm btn-light border flex-grow-1" (click)="clearFilters()">
            <i class="bi bi-x-circle me-1"></i>Clear
          </button>
          <button class="btn btn-sm btn-light border" (click)="load()" [disabled]="loading()">
            <i class="bi bi-arrow-clockwise"></i>
          </button>
        </div>
      </div>
    </div>

    <div class="hms-card">
      @if (loading()) {
        <app-loader [rows]="6" />
      } @else if (!filtered().length) {
        <app-empty-state icon="bi-calendar-x"
          title="No appointments found"
          text="Click Book an Appointment to schedule a patient visit.">
          @if (canCreate()) {
            <a routerLink="/appointments/new" class="btn btn-gradient mt-2">
              <i class="bi bi-calendar2-plus me-1"></i>Book an Appointment
            </a>
          }
        </app-empty-state>
      } @else {
        <div class="table-responsive">
          <table class="table hms-table mb-0 align-middle">
            <thead>
              <tr>
                <th>Code / Token</th>
                <th>Patient</th>
                <th>Doctor & Dept</th>
                <th>Date & Time</th>
                <th>Type & Fee</th>
                <th>Status</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (a of filtered() | paginate: page() : pageSize; track a.appointmentId) {
                <tr>
                  <td>
                    <code class="small fw-semibold">{{ a.appointmentCode }}</code>
                    @if (a.tokenNumber) {
                      <div class="badge bg-info-subtle text-info mt-1">Token #{{ a.tokenNumber }}</div>
                    }
                  </td>
                  <td>
                    <div class="fw-medium">{{ cleanName(a.patientName) }}</div>
                    <div class="text-muted-2 small">{{ a.patientCode }}</div>
                  </td>
                  <td>
                    <div class="fw-medium">{{ formatDoctorName(a.doctorName) }}</div>
                    <div class="text-muted-2 small">{{ a.departmentName }}</div>
                  </td>
                  <td>
                    <div class="fw-medium">{{ a.appointmentDate | date:'mediumDate' }}</div>
                    <div class="text-muted-2 small">{{ a.appointmentTime }}</div>
                  </td>
                  <td>
                    <span class="badge bg-secondary-subtle text-secondary rounded-pill">
                      {{ typeLabel(a.appointmentType) }}
                    </span>
                    <div class="small fw-semibold mt-1">৳{{ a.consultationFee ?? 0 }}</div>
                  </td>
                  <td><app-status-badge [status]="a.status" context="appointment" /></td>
                  <td class="text-end">
                    <div class="d-inline-flex gap-1">
                      <a [routerLink]="['/appointments', a.appointmentId]"
                        class="btn btn-icon btn-sm btn-soft-info" title="View Details">
                        <i class="bi bi-eye"></i>
                      </a>
                      @if (canManageStaff()) {
                        <button class="btn btn-icon btn-sm btn-soft-primary" (click)="openEdit(a)" title="Edit">
                          <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-icon btn-sm btn-soft-success" (click)="quickStatus(a)" title="Advance Status">
                          <i class="bi bi-arrow-repeat"></i>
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

    <!-- Edit Existing Appointment Modal -->
    <div class="modal fade" #modalRef tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-lg overflow-hidden">
          <div class="modal-header border-bottom">
            <div class="d-flex align-items-center gap-2">
              <span class="brand-badge-icon"><i class="bi bi-pencil-square"></i></span>
              <div>
                <h5 class="modal-title fw-bold mb-0">Edit Appointment</h5>
                <small class="text-muted-2">Update appointment schedule, visit type, or payment status</small>
              </div>
            </div>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>

          <div class="modal-body p-4">
            <form [formGroup]="form" (ngSubmit)="saveEdit()">
              <div class="row g-3">
                <div class="col-md-4">
                  <label class="form-label fw-medium">Appointment Code</label>
                  <input type="text" class="form-control hms-input font-monospace" formControlName="appointmentCode" readOnly>
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Appointment Date <span class="text-danger">*</span></label>
                  <input type="date" class="form-control hms-input" formControlName="appointmentDate">
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Time <span class="text-danger">*</span></label>
                  <input type="time" class="form-control hms-input" formControlName="appointmentTime">
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Visit Type</label>
                  <select class="form-select hms-input" formControlName="appointmentType" (change)="onDoctorSelect()">
                    <option [ngValue]="0">New Consultation</option>
                    <option [ngValue]="1">Follow-Up</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Consultation Fee (৳)</label>
                  <input type="number" class="form-control hms-input" formControlName="consultationFee" min="0">
                </div>
                <div class="col-md-4 d-flex align-items-end">
                  <div class="form-check form-switch mb-2">
                    <input class="form-check-input" type="checkbox" id="apptPaid" formControlName="isPaid">
                    <label class="form-check-label fw-medium" for="apptPaid">Consultation Fee Paid</label>
                  </div>
                </div>
                <div class="col-12">
                  <label class="form-label fw-medium">Reason for Visit / Chief Complaint</label>
                  <textarea class="form-control hms-input" formControlName="reasonForVisit" rows="2"></textarea>
                </div>
                <div class="col-12">
                  <label class="form-label fw-medium">Additional Notes</label>
                  <textarea class="form-control hms-input" formControlName="notes" rows="2"></textarea>
                </div>
              </div>
              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-gradient" [disabled]="saving()">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                  Update Appointment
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
      .brand-badge-icon {
        width: 40px;
        height: 40px;
        border-radius: 11px;
        background: linear-gradient(135deg, #0fb9b1, #0ea5e9);
        color: #fff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.2rem;
      }
    `,
  ],
})
export class AppointmentList implements OnInit {
  private svc = inject(AppointmentsService);
  private doctorSvc = inject(DoctorsService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  @ViewChild('modalRef') modalRef!: ElementRef;

  appts = signal<Appointment[]>([]);
  doctors = signal<Doctor[]>([]);
  loading = signal(true);
  saving = signal(false);
  search = signal('');
  dateFilter = signal('');
  statusFilter = signal('');
  page = signal(1);
  pageSize = 10;
  editingId = signal<number | null>(null);
  readonly todayStr = new Date().toISOString().split('T')[0];

  canCreate = computed(() => this.auth.hasRole('Admin', 'Receptionist', 'Doctor'));
  canManageStaff = computed(() => this.auth.hasRole('Admin', 'Receptionist', 'Doctor'));

  statusOptions = Object.entries(APPOINTMENT_STATUS_LABELS).map(([v, l]) => ({ value: Number(v), label: l }));

  filtered = computed(() => {
    const t = this.search().toLowerCase();
    const d = this.dateFilter();
    const s = this.statusFilter().toLowerCase();
    return this.appts().filter(
      (a) =>
        (!t || `${a.patientName ?? ''} ${a.doctorName ?? ''} ${a.appointmentCode ?? ''}`.toLowerCase().includes(t)) &&
        (!d || a.appointmentDate?.startsWith(d)) &&
        (!s || String(a.status).toLowerCase() === s),
    );
  });

  form = this.fb.group({
    appointmentCode: ['', Validators.required],
    doctorId: [null as number | null],
    appointmentDate: [this.todayStr, Validators.required],
    appointmentTime: ['10:00', Validators.required],
    appointmentType: [0],
    consultationFee: [500, [Validators.required, Validators.min(0)]],
    reasonForVisit: [''],
    notes: [''],
    isPaid: [false],
  });

  ngOnInit() {
    this.load();
    this.doctorSvc.getAll().subscribe({ next: (d) => this.doctors.set(d ?? []), error: () => {} });
  }

  load() {
    this.loading.set(true);
    this.svc.getAll().subscribe({
      next: (a) => {
        this.appts.set(a ?? []);
        this.loading.set(false);
      },
      error: (e) => {
        this.toast.apiError(e);
        this.loading.set(false);
      },
    });
  }

  setSearch(v: string) { this.search.set(v); this.page.set(1); }
  setDate(v: string) { this.dateFilter.set(v); this.page.set(1); }
  setStatus(v: string) { this.statusFilter.set(v); this.page.set(1); }
  clearFilters() { this.search.set(''); this.dateFilter.set(''); this.statusFilter.set(''); this.page.set(1); }

  typeLabel(v: string | number) {
    if (typeof v === 'string' && isNaN(Number(v))) return v;
    return APPOINTMENT_TYPE_LABELS[Number(v)] ?? String(v);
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

  onDoctorSelect() {
    const docId = this.form.get('doctorId')?.value;
    const type = Number(this.form.get('appointmentType')?.value ?? 0);
    const doc = this.doctors().find((d) => d.doctorId === Number(docId));
    if (doc) {
      const fee = type === 1 ? (doc.followUpFee ?? doc.consultationFee ?? 300) : (doc.consultationFee ?? 500);
      this.form.patchValue({ consultationFee: fee });
    }
  }

  openEdit(a: Appointment) {
    this.editingId.set(a.appointmentId);
    const timeVal = (a.appointmentTime ?? '10:00').slice(0, 5);
    const typeVal = a.appointmentType === 'FollowUp' || a.appointmentType === 1 ? 1 : 0;
    this.form.patchValue({
      appointmentCode: a.appointmentCode,
      doctorId: a.doctorId,
      appointmentDate: a.appointmentDate?.split('T')[0] ?? this.todayStr,
      appointmentTime: timeVal,
      appointmentType: typeVal,
      consultationFee: a.consultationFee ?? 500,
      reasonForVisit: a.reasonForVisit ?? a.chiefComplaint ?? '',
      notes: a.notes ?? '',
      isPaid: a.isPaid ?? false,
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).show();
  }

  private formatTimeSpan(t: string): string {
    if (!t) return '10:00:00';
    return t.length === 5 ? `${t}:00` : t;
  }

  saveEdit() {
    const editId = this.editingId();
    if (!editId) return;
    this.saving.set(true);
    const v = this.form.getRawValue();

    this.svc
      .update(editId, {
        appointmentDate: v.appointmentDate!,
        appointmentTime: this.formatTimeSpan(v.appointmentTime!),
        appointmentType: Number(v.appointmentType ?? 0),
        reasonForVisit: v.reasonForVisit || null,
        consultationFee: Number(v.consultationFee ?? 0),
        notes: v.notes || null,
        isPaid: !!v.isPaid,
      })
      .subscribe({
        next: () => {
          this.toast.success('Appointment updated.');
          this.saving.set(false);
          (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).hide();
          this.load();
        },
        error: (e) => {
          this.toast.apiError(e);
          this.saving.set(false);
        },
      });
  }

  quickStatus(a: Appointment) {
    const statusMap: Record<string, number> = {
      Pending: 0,
      Confirmed: 1,
      CheckedIn: 2,
      InProgress: 3,
      Completed: 4,
      Cancelled: 5,
      NoShow: 6,
    };
    const curr = typeof a.status === 'number' ? a.status : (statusMap[String(a.status)] ?? 0);
    const next = (curr + 1) % 5;
    this.svc.updateStatus(a.appointmentId, next).subscribe({
      next: () => {
        this.toast.success('Appointment status updated.');
        this.load();
      },
      error: (e) => this.toast.apiError(e),
    });
  }
}
