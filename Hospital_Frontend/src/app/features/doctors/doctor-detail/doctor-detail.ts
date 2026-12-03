import { CommonModule, DatePipe } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { DAY_NAMES, Doctor, DoctorSchedule, DoctorsService } from '../doctors.service';

@Component({
  selector: 'app-doctor-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, ReactiveFormsModule, RouterLink, PageHeader, Loader, StatusBadge],
  template: `
    <app-page-header [title]="doc() ? doc()!.firstName + ' ' + doc()!.lastName : 'Doctor Detail'" icon="bi-person-badge">
      <div class="d-flex gap-2">
        @if (doc() && canBookAppointment()) {
          <a [routerLink]="['/appointments/new']"
             [queryParams]="{ doctorId: doc()!.doctorId, departmentId: doc()!.departmentId }"
             class="btn btn-gradient btn-sm">
            <i class="bi bi-calendar2-plus me-1"></i>Book Appointment
          </a>
        }
        <a routerLink="/doctors" class="btn btn-outline-secondary btn-sm"><i class="bi bi-arrow-left me-1"></i>Back</a>
      </div>
    </app-page-header>

    @if (loading()) {
      <app-loader [rows]="4" />
    } @else if (!doc()) {
      <div class="alert alert-warning">Doctor not found.</div>
    } @else {
      <div class="row g-4">
        <!-- Profile Card -->
        <div class="col-lg-4">
          <div class="card hms-card text-center p-4">
            <div class="position-relative d-inline-block mx-auto mb-3">
              <img [src]="avatarUrl()" [alt]="doc()!.firstName"
                   (error)="onImgError($event)"
                   class="rounded-circle border shadow-sm"
                   style="width:96px;height:96px;object-fit:cover;background:#f8fafc;">
              @if (canManage()) {
                <input type="file" #detailPhotoInput hidden accept="image/*" (change)="onPhotoSelected($event)">
                <button type="button"
                        class="btn btn-sm btn-primary rounded-circle position-absolute bottom-0 end-0 shadow-sm d-flex align-items-center justify-content-center"
                        style="width:30px;height:30px;padding:0;"
                        title="Change Doctor Photo"
                        [disabled]="uploadingPhoto()"
                        (click)="detailPhotoInput.click()">
                  @if (uploadingPhoto()) {
                    <span class="spinner-border spinner-border-sm" style="width:14px;height:14px;"></span>
                  } @else {
                    <i class="bi bi-camera-fill" style="font-size:0.8rem;"></i>
                  }
                </button>
              }
            </div>
            <h5 class="fw-bold mb-1">{{ doc()!.firstName }} {{ doc()!.lastName }}</h5>
            @if (doc()!.firstNameBangla) { <div class="text-muted-2 small mb-1">{{ doc()!.firstNameBangla }} {{ doc()!.lastNameBangla }}</div> }
            <p class="text-muted-2 mb-3">{{ doc()!.designation ?? doc()!.specialization }}</p>
            <span class="badge rounded-pill fs-6 px-3" [class.bg-success]="doc()!.isAvailable" [class.bg-secondary]="!doc()!.isAvailable">
              {{ doc()!.isAvailable ? 'Available' : 'Unavailable' }}
            </span>
            <div class="mt-2">
              @if (doc()!.userName) {
                <span class="badge bg-info-subtle text-info border border-info-subtle px-2 py-1" title="User account enabled for portal login">
                  <i class="bi bi-person-check me-1"></i>Portal User: {{ doc()!.userName }}
                </span>
              } @else {
                <span class="badge bg-secondary-subtle text-secondary border border-secondary-subtle px-2 py-1" title="Visiting / External Consultant without login">
                  <i class="bi bi-person-dash me-1"></i>Non-user Consultant
                </span>
              }
            </div>
            <hr class="my-3">
            <div class="text-start small">
              <div class="d-flex gap-2 mb-2 text-muted-2">
                <i class="bi bi-building mt-1"></i><span>{{ doc()!.departmentName ?? '—' }}</span>
              </div>
              @if (doc()!.govtHospitalAffiliation) {
                <div class="d-flex gap-2 mb-2 text-muted-2">
                  <i class="bi bi-hospital mt-1"></i><span>{{ doc()!.govtHospitalAffiliation }}</span>
                </div>
              }
              <div class="d-flex gap-2 mb-2 text-muted-2">
                <i class="bi bi-telephone mt-1"></i><span>{{ doc()!.phoneNumber ?? '—' }}</span>
              </div>
              <div class="d-flex gap-2 mb-2 text-muted-2">
                <i class="bi bi-envelope mt-1"></i><span>{{ doc()!.email ?? '—' }}</span>
              </div>
              @if (doc()!.yearsOfExperience) {
                <div class="d-flex gap-2 mb-2 text-muted-2">
                  <i class="bi bi-award mt-1"></i><span>{{ doc()!.yearsOfExperience }} years experience</span>
                </div>
              }
            </div>
          </div>

          <!-- Fees -->
          <div class="card hms-card mt-4">
            <div class="card-body">
              <h6 class="fw-semibold mb-3"><i class="bi bi-cash-coin me-2 text-success"></i>Consultation Fees</h6>
              <div class="d-flex justify-content-between mb-2">
                <span class="text-muted-2">New Consultation</span>
                <strong>৳{{ doc()!.consultationFee ?? 0 }}</strong>
              </div>
              <div class="d-flex justify-content-between">
                <span class="text-muted-2">Follow-up</span>
                <strong>৳{{ doc()!.followUpFee ?? 0 }}</strong>
              </div>
            </div>
          </div>
        </div>

        <!-- Details -->
        <div class="col-lg-8">
          <div class="card hms-card mb-4">
            <div class="card-header border-0 pb-0">
              <h5 class="fw-semibold mb-0"><i class="bi bi-info-circle me-2 text-primary"></i>Professional Information</h5>
            </div>
            <div class="card-body">
              <div class="row g-3">
                <div class="col-sm-6"><label class="text-muted-2 small">BMDC No.</label><div class="fw-medium font-monospace">{{ doc()!.bmdcRegistrationNumber }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Qualification</label><div class="fw-medium">{{ doc()!.qualification ?? '—' }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Specialization</label><div class="fw-medium">{{ doc()!.specialization ?? '—' }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Joining Date</label><div class="fw-medium">{{ doc()!.joiningDate | date:'mediumDate' }}</div></div>
                @if (doc()!.bio) {
                  <div class="col-12"><label class="text-muted-2 small">Biography & Achievements</label><p class="mb-0">{{ doc()!.bio }}</p></div>
                }
              </div>
            </div>
          </div>

          <!-- Schedules -->
          <div class="card hms-card">
            <div class="card-header border-0 pb-0 d-flex justify-content-between align-items-center">
              <h5 class="fw-semibold mb-0"><i class="bi bi-clock me-2 text-primary"></i>Weekly Schedule</h5>
              @if (canManage()) {
                <button class="btn btn-sm btn-gradient" (click)="openAddSchedule()">
                  <i class="bi bi-plus-lg me-1"></i>Add Schedule
                </button>
              }
            </div>
            <div class="card-body p-0 mt-3">
              @if (!schedules().length) {
                <div class="text-center py-4 text-muted-2"><i class="bi bi-calendar-x me-2"></i>No schedule defined yet.</div>
              } @else {
                <div class="table-responsive">
                  <table class="table hms-table mb-0 align-middle">
                    <thead>
                      <tr>
                        <th>Day</th>
                        <th>Start Time</th>
                        <th>End Time</th>
                        <th>Max Appts</th>
                        <th>Slot (min)</th>
                        <th>Status</th>
                        @if (canManage()) { <th class="text-end">Actions</th> }
                      </tr>
                    </thead>
                    <tbody>
                      @for (s of schedules(); track s.scheduleId) {
                        <tr>
                          <td class="fw-medium">{{ dayName(s.dayOfWeek) }}</td>
                          <td>{{ s.startTime }}</td>
                          <td>{{ s.endTime }}</td>
                          <td>{{ s.maxAppointments ?? '—' }}</td>
                          <td>{{ s.slotDurationMinutes ?? 15 }} min</td>
                          <td><app-status-badge [status]="s.isActive" /></td>
                          @if (canManage()) {
                            <td class="text-end">
                              <button class="btn btn-sm btn-outline-danger" (click)="deleteSchedule(s)">
                                <i class="bi bi-trash3"></i>
                              </button>
                            </td>
                          }
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    }

    <!-- Add Schedule Modal -->
    <div class="modal fade" #schedModalRef tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">Add Weekly Schedule</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4">
            <form [formGroup]="schedForm" (ngSubmit)="saveSchedule()">
              <div class="row g-3">
                <div class="col-12">
                  <label class="form-label fw-medium">Day of Week <span class="text-danger">*</span></label>
                  <select class="form-select hms-input" formControlName="dayOfWeek">
                    @for (day of dayNames; track $index) {
                      <option [ngValue]="$index">{{ day }}</option>
                    }
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Start Time <span class="text-danger">*</span></label>
                  <input type="time" class="form-control hms-input" formControlName="startTime">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">End Time <span class="text-danger">*</span></label>
                  <input type="time" class="form-control hms-input" formControlName="endTime">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Max Appointments</label>
                  <input type="number" class="form-control hms-input" formControlName="maxAppointments" min="1">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Slot Duration (Min)</label>
                  <input type="number" class="form-control hms-input" formControlName="slotDurationMinutes" min="5">
                </div>
              </div>
              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-gradient" [disabled]="savingSched()">
                  @if (savingSched()) { <span class="spinner-border spinner-border-sm me-1"></span> } Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DoctorDetail implements OnInit {
  private svc = inject(DoctorsService);
  private auth = inject(AuthService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);

  @ViewChild('schedModalRef') schedModalRef!: ElementRef;

  doc = signal<Doctor | null>(null);
  schedules = signal<DoctorSchedule[]>([]);
  loading = signal(true);
  savingSched = signal(false);
  uploadingPhoto = signal(false);
  dayNames = DAY_NAMES;

  canManage = computed(() => this.auth.hasRole('Admin', 'Doctor'));
  canBookAppointment = computed(() => this.auth.hasRole('Admin', 'Doctor', 'Receptionist', 'Patient', 'User'));

  schedForm = this.fb.group({
    dayOfWeek: [0, Validators.required],
    startTime: ['17:00', Validators.required],
    endTime: ['21:00', Validators.required],
    maxAppointments: [25, [Validators.required, Validators.min(1)]],
    slotDurationMinutes: [15, [Validators.required, Validators.min(5)]],
  });

  avatarUrl(): string {
    return this.svc.avatarFor(this.doc());
  }

  onImgError(event: Event): void {
    this.svc.onImageError(event, this.doc()?.gender);
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const currentDoc = this.doc();
    if (!file || !currentDoc) return;

    if (!file.type.startsWith('image/')) {
      this.toast.error('Please select a valid image file.');
      input.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.toast.error('Profile image size cannot exceed 5 MB.');
      input.value = '';
      return;
    }

    this.uploadingPhoto.set(true);
    this.svc.uploadProfileImage(file, currentDoc.doctorId).subscribe({
      next: (res) => {
        this.uploadingPhoto.set(false);
        if (res?.url) {
          this.doc.update((d) => (d ? { ...d, profileImageUrl: res.url! } : d));
        }
        this.toast.success('Doctor profile photo updated.');
      },
      error: (err) => {
        this.uploadingPhoto.set(false);
        this.toast.apiError(err);
      },
    });
    input.value = '';
  }

  dayName(d: number | string) {
    if (typeof d === 'string' && isNaN(Number(d))) return d;
    return DAY_NAMES[Number(d)] ?? String(d);
  }

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.svc.getById(id).subscribe({
      next: (d) => { this.doc.set(d); this.loading.set(false); },
      error: (e) => { this.toast.apiError(e); this.loading.set(false); },
    });
    this.loadSchedules(id);
  }

  loadSchedules(id: number) {
    this.svc.getSchedules(id).subscribe({
      next: (s) => this.schedules.set(s ?? []),
      error: () => {},
    });
  }

  openAddSchedule() {
    this.schedForm.reset({
      dayOfWeek: 0,
      startTime: '17:00',
      endTime: '21:00',
      maxAppointments: 25,
      slotDurationMinutes: 15,
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.schedModalRef.nativeElement).show();
  }

  private toTimeSpan(time: string): string {
    if (!time) return '17:00:00';
    return time.length === 5 ? `${time}:00` : time;
  }

  saveSchedule() {
    if (this.schedForm.invalid || !this.doc()) return;
    this.savingSched.set(true);
    const v = this.schedForm.getRawValue();
    const dto = {
      dayOfWeek: Number(v.dayOfWeek),
      startTime: this.toTimeSpan(v.startTime!),
      endTime: this.toTimeSpan(v.endTime!),
      roomId: null,
      maxAppointments: Number(v.maxAppointments ?? 25),
      slotDurationMinutes: Number(v.slotDurationMinutes ?? 15),
      effectiveFrom: null,
      effectiveTo: null,
    };
    const docId = this.doc()!.doctorId;
    this.svc.addSchedule(docId, dto).subscribe({
      next: () => {
        this.toast.success('Schedule added.');
        this.savingSched.set(false);
        (window as any).bootstrap.Modal.getOrCreateInstance(this.schedModalRef.nativeElement).hide();
        this.loadSchedules(docId);
      },
      error: (e) => {
        this.toast.apiError(e);
        this.savingSched.set(false);
      },
    });
  }

  deleteSchedule(s: DoctorSchedule) {
    this.confirm.delete(`Delete schedule for ${this.dayName(s.dayOfWeek)}?`).then(ok => {
      if (!ok) return;
      this.svc.deleteSchedule(s.scheduleId).subscribe({
        next: () => {
          this.toast.success('Schedule deleted.');
          this.loadSchedules(this.doc()!.doctorId);
        },
        error: (e) => this.toast.apiError(e),
      });
    });
  }
}
