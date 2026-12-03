import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PaginatePipe, Pagination } from '../../../shared/components/pagination/pagination';
import { DepartmentLookup, ROOM_TYPES, RoomOverview, WardService } from '../ward.service';

@Component({
  selector: 'app-ward-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PageHeader, Pagination, PaginatePipe, Loader, EmptyState],
  template: `
    <app-page-header title="Wards & Rooms" subtitle="Manage hospital rooms and bed availability" icon="bi-hospital">
      @if (isAdmin()) {
        <button class="btn btn-gradient d-flex align-items-center gap-2" (click)="openCreate()">
          <i class="bi bi-plus-circle-fill"></i><span>Add Room</span>
        </button>
      }
      <a routerLink="/ward/beds" class="btn btn-outline-primary d-flex align-items-center gap-2">
        <i class="bi bi-grid-3x3-gap"></i><span>Beds</span>
      </a>
      <a routerLink="/ward/admissions" class="btn btn-outline-info d-flex align-items-center gap-2">
        <i class="bi bi-person-check"></i><span>Admissions</span>
      </a>
    </app-page-header>

    <!-- Stats row -->
    <div class="row g-3 mb-4">
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card p-3 text-center">
          <div class="fs-2 fw-bold" style="color:var(--hms-primary);">{{ totalBeds() }}</div>
          <div class="text-muted-2 small">Total Beds</div>
        </div>
      </div>
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card p-3 text-center">
          <div class="fs-2 fw-bold text-success">{{ availBeds() }}</div>
          <div class="text-muted-2 small">Available</div>
        </div>
      </div>
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card p-3 text-center">
          <div class="fs-2 fw-bold text-warning">{{ occupiedBeds() }}</div>
          <div class="text-muted-2 small">Occupied</div>
        </div>
      </div>
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card p-3 text-center">
          <div class="fs-2 fw-bold text-info">{{ rooms().length }}</div>
          <div class="text-muted-2 small">Rooms</div>
        </div>
      </div>
    </div>

    <div class="row g-4">
      @if (loading()) {
        <app-loader [rows]="4" />
      } @else if (!rooms().length) {
        <app-empty-state icon="bi-hospital" title="No rooms found" text="Click 'Add Room' to create wards, cabins, or ICU rooms." />
      } @else {
        @for (room of rooms() | paginate: page() : pageSize; track room.roomId) {
          <div class="col-md-6 col-xl-4">
            <div class="card hms-card h-100">
              <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-3">
                  <div>
                    <h6 class="fw-bold mb-1">Room {{ room.roomNumber }}</h6>
                    <span class="badge rounded-pill bg-primary-subtle text-primary">{{ room.roomType }}</span>
                    @if (room.floorNumber) {
                      <span class="badge rounded-pill bg-secondary-subtle text-secondary ms-1">Floor {{ room.floorNumber }}</span>
                    }
                  </div>
                  @if (room.dailyChargeAmount !== null && room.dailyChargeAmount !== undefined) {
                    <div class="text-end">
                      <div class="fw-bold">৳{{ room.dailyChargeAmount }}</div>
                      <div class="text-muted-2 small">per day</div>
                    </div>
                  }
                </div>
                <!-- Bed availability bar -->
                <div class="mb-2 d-flex justify-content-between small text-muted-2">
                  <span>{{ room.availableBeds }} available / {{ room.totalBeds }} beds (Cap: {{ room.capacity }})</span>
                  <span>{{ occupancyPct(room) }}% full</span>
                </div>
                <div class="progress" style="height:8px;">
                  <div class="progress-bar" [class.bg-success]="occupancyPct(room) < 70"
                       [class.bg-warning]="occupancyPct(room) >= 70 && occupancyPct(room) < 90"
                       [class.bg-danger]="occupancyPct(room) >= 90"
                       [style.width.%]="occupancyPct(room)"></div>
                </div>
                @if (room.departmentName) {
                  <div class="mt-2 text-muted-2 small"><i class="bi bi-building me-1"></i>{{ room.departmentName }}</div>
                }
              </div>
              @if (isAdmin()) {
                <div class="card-footer border-0 bg-transparent d-flex gap-2">
                  <button class="btn btn-sm btn-outline-primary flex-grow-1" (click)="openEdit(room)">
                    <i class="bi bi-pencil me-1"></i>Edit Room
                  </button>
                </div>
              }
            </div>
          </div>
        }
        <div class="col-12">
          <div class="hms-card"><app-pagination [total]="rooms().length" [pageSize]="pageSize" [(page)]="page" /></div>
        </div>
      }
    </div>

    <!-- Modal -->
    <div class="modal fade" #modalRef tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">{{ editing() ? 'Edit Room' : 'Add New Room / Ward' }}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4">
            <form [formGroup]="form" (ngSubmit)="save()">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label fw-medium">Room Number <span class="text-danger">*</span></label>
                  <input type="text" class="form-control hms-input" formControlName="roomNumber"
                    placeholder="e.g. W-101 or CAB-202" [readOnly]="!!editing()" [class.is-invalid]="inv('roomNumber')">
                  <div class="invalid-feedback">Room number is required.</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Room Type <span class="text-danger">*</span></label>
                  <select class="form-select hms-input" formControlName="roomType">
                    @for (t of roomTypes; track t) { <option [value]="t">{{ t }}</option> }
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Department</label>
                  <select class="form-select hms-input" formControlName="departmentId">
                    <option [ngValue]="null">— General / All —</option>
                    @for (d of departments(); track d.departmentId) {
                      <option [ngValue]="d.departmentId">{{ d.departmentName }}</option>
                    }
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Floor Number</label>
                  <input type="text" class="form-control hms-input" formControlName="floorNumber" placeholder="e.g. 1">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Bed Capacity <span class="text-danger">*</span></label>
                  <input type="number" class="form-control hms-input" formControlName="capacity" min="1">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Daily Charge (৳) <span class="text-danger">*</span></label>
                  <input type="number" class="form-control hms-input" formControlName="dailyChargeAmount" min="0">
                </div>
              </div>
              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-gradient" [disabled]="saving()">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> } Save Room
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class WardList implements OnInit {
  private svc = inject(WardService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  @ViewChild('modalRef') modalRef!: ElementRef;

  rooms = signal<RoomOverview[]>([]);
  departments = signal<DepartmentLookup[]>([]);
  loading = signal(true);
  saving = signal(false);
  page = signal(1);
  pageSize = 9;
  editing = signal<RoomOverview | null>(null);
  readonly roomTypes = ROOM_TYPES;

  isAdmin = computed(() => this.auth.hasRole('Admin'));
  totalBeds = computed(() => this.rooms().reduce((s, r) => s + (r.totalBeds ?? 0), 0));
  availBeds = computed(() => this.rooms().reduce((s, r) => s + (r.availableBeds ?? 0), 0));
  occupiedBeds = computed(() => this.totalBeds() - this.availBeds());

  form = this.fb.group({
    roomNumber: ['', Validators.required],
    roomType: ['General'],
    departmentId: [null as number | null],
    floorNumber: ['1'],
    capacity: [4, [Validators.required, Validators.min(1)]],
    dailyChargeAmount: [1000, [Validators.required, Validators.min(0)]],
  });

  occupancyPct(r: RoomOverview) {
    if (!r.totalBeds) return 0;
    return Math.round(((r.totalBeds - r.availableBeds) / r.totalBeds) * 100);
  }

  ngOnInit() {
    this.load();
    this.svc.getDepartments().subscribe({ next: d => this.departments.set(d ?? []), error: () => {} });
  }

  load() {
    this.loading.set(true);
    this.svc.getRooms().subscribe({
      next: (r) => { this.rooms.set(r ?? []); this.loading.set(false); },
      error: (e) => { this.toast.apiError(e); this.loading.set(false); },
    });
  }

  inv(c: string) { const f = this.form.get(c); return f?.invalid && (f.touched || f.dirty); }

  openCreate() {
    this.editing.set(null);
    this.form.reset({
      roomNumber: 'RM-' + Math.floor(100 + Math.random() * 900),
      roomType: 'General',
      departmentId: this.departments()[0]?.departmentId ?? null,
      floorNumber: '1',
      capacity: 4,
      dailyChargeAmount: 1000,
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).show();
  }

  openEdit(r: RoomOverview) {
    this.editing.set(r);
    this.form.patchValue({
      roomNumber: r.roomNumber,
      roomType: String(r.roomType),
      departmentId: r.departmentId ?? null,
      floorNumber: r.floorNumber ?? '1',
      capacity: r.capacity ?? r.totalBeds ?? 1,
      dailyChargeAmount: r.dailyChargeAmount ?? 1000,
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).show();
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const dto = {
      roomNumber: v.roomNumber!,
      roomType: v.roomType as any,
      departmentId: v.departmentId ? Number(v.departmentId) : null,
      floorNumber: v.floorNumber ? String(v.floorNumber) : '1',
      capacity: Number(v.capacity ?? 1),
      dailyChargeAmount: Number(v.dailyChargeAmount ?? 0),
      isActive: true,
    };
    const op = this.editing()
      ? this.svc.updateRoom(this.editing()!.roomId, dto)
      : this.svc.createRoom(dto);
    op.subscribe({
      next: () => {
        this.toast.success(this.editing() ? 'Room updated.' : 'Room created.');
        this.saving.set(false);
        (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).hide();
        this.load();
      },
      error: (e) => { this.toast.apiError(e); this.saving.set(false); },
    });
  }
}
