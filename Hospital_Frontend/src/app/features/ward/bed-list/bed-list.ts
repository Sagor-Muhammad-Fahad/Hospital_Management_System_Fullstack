import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PaginatePipe, Pagination } from '../../../shared/components/pagination/pagination';
import { BED_STATUSES, Bed, BedStatus, RoomOverview, WardService } from '../ward.service';

@Component({
  selector: 'app-bed-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PageHeader, Pagination, PaginatePipe, Loader, EmptyState],
  template: `
    <app-page-header title="Bed Management" subtitle="Track bed status and availability across rooms" icon="bi-grid-3x3-gap">
      <a routerLink="/ward" class="btn btn-outline-secondary d-flex align-items-center gap-2">
        <i class="bi bi-hospital"></i><span>Rooms</span>
      </a>
      <a routerLink="/ward/admissions" class="btn btn-outline-info d-flex align-items-center gap-2">
        <i class="bi bi-person-check"></i><span>Admissions</span>
      </a>
      @if (isAdmin()) {
        <button class="btn btn-gradient d-flex align-items-center gap-2" (click)="openCreate()">
          <i class="bi bi-plus-circle-fill"></i><span>Add Bed</span>
        </button>
      }
    </app-page-header>

    <!-- Status summary cards -->
    <div class="row g-3 mb-4">
      @for (s of bedStatuses; track s) {
        <div class="col-sm-3">
          <div class="card hms-card p-3 text-center clickable-card" (click)="statusFilter.set(s)"
               [class.border-primary]="statusFilter() === s">
            <div class="fs-2 fw-bold"
              [class.text-success]="s === 'Available'"
              [class.text-danger]="s === 'Occupied'"
              [class.text-warning]="s === 'Maintenance'"
              [class.text-info]="s === 'Reserved'">
              {{ countByStatus(s) }}
            </div>
            <div class="text-muted-2 small">{{ s }}</div>
          </div>
        </div>
      }
    </div>

    <!-- Filters -->
    <div class="hms-card mb-4 p-3">
      <div class="row g-3 align-items-center">
        <div class="col-md-5">
          <div class="input-group">
            <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-muted"></i></span>
            <input type="text" class="form-control border-start-0 ps-0" placeholder="Search bed number..."
              [value]="search()" (input)="search.set($any($event.target).value)">
          </div>
        </div>
        <div class="col-md-5">
          <div class="btn-group btn-group-sm" role="group">
            <button type="button" class="btn"
              [class.btn-secondary]="statusFilter() === ''"
              [class.btn-outline-secondary]="statusFilter() !== ''"
              (click)="statusFilter.set('')">All</button>
            @for (s of bedStatuses; track s) {
              <button type="button" class="btn"
                [class.btn-outline-secondary]="statusFilter() !== s"
                [class.btn-success]="statusFilter() === s && s === 'Available'"
                [class.btn-danger]="statusFilter() === s && s === 'Occupied'"
                [class.btn-warning]="statusFilter() === s && s === 'Maintenance'"
                [class.btn-info]="statusFilter() === s && s === 'Reserved'"
                (click)="statusFilter.set(s)">{{ s }}</button>
            }
          </div>
        </div>
        <div class="col-md-2 text-end"><small class="text-muted-2">{{ filtered().length }} beds</small></div>
      </div>
    </div>

    <div class="hms-card">
      @if (loading()) {
        <app-loader [rows]="6" />
      } @else if (!filtered().length) {
        <app-empty-state icon="bi-grid-3x3-gap" title="No beds found" text="Click 'Add Bed' to assign beds to hospital rooms." />
      } @else {
        <div class="table-responsive">
          <table class="table hms-table mb-0 align-middle">
            <thead>
              <tr>
                <th>Bed No.</th>
                <th>Room</th>
                <th>Type</th>
                <th>Daily Charge</th>
                <th>Status</th>
                @if (isAdmin()) { <th class="text-end">Actions</th> }
              </tr>
            </thead>
            <tbody>
              @for (b of filtered() | paginate: page() : pageSize; track b.bedId) {
                <tr>
                  <td><code class="fw-bold">{{ b.bedNumber }}</code></td>
                  <td class="fw-medium">{{ roomName(b.roomId) }}</td>
                  <td><span class="badge bg-secondary-subtle text-secondary rounded-pill">{{ b.bedType || 'Standard' }}</span></td>
                  <td class="text-muted-2">{{ b.dailyChargeAmount !== null && b.dailyChargeAmount !== undefined ? '৳' + b.dailyChargeAmount : '—' }}</td>
                  <td>
                    <span class="badge rounded-pill"
                      [class.bg-success]="statusLabel(b.status) === 'Available'"
                      [class.bg-danger]="statusLabel(b.status) === 'Occupied'"
                      [class.bg-warning]="statusLabel(b.status) === 'Maintenance'"
                      [class.bg-info]="statusLabel(b.status) === 'Reserved'"
                      [class.text-dark]="statusLabel(b.status) === 'Maintenance' || statusLabel(b.status) === 'Reserved'">
                      {{ statusLabel(b.status) }}
                    </span>
                  </td>
                  @if (isAdmin()) {
                    <td class="text-end">
                      <div class="d-inline-flex gap-1">
                        <button class="btn btn-icon btn-sm btn-soft-primary" (click)="openEdit(b)" title="Edit">
                          <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-icon btn-sm btn-soft-danger" (click)="onDelete(b)" title="Delete">
                          <i class="bi bi-trash3"></i>
                        </button>
                      </div>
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

    <!-- Modal -->
    <div class="modal fade" #modalRef tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">{{ editing() ? 'Edit Bed' : 'Add New Bed' }}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4">
            <form [formGroup]="form" (ngSubmit)="save()">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label fw-medium">Bed Number <span class="text-danger">*</span></label>
                  <input type="text" class="form-control hms-input" formControlName="bedNumber"
                    placeholder="e.g. B-101A" [readOnly]="!!editing()" [class.is-invalid]="inv('bedNumber')">
                  <div class="invalid-feedback">Bed number is required.</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Room <span class="text-danger">*</span></label>
                  <select class="form-select hms-input" formControlName="roomId"
                    (change)="onRoomSelect()" [class.is-invalid]="inv('roomId')">
                    <option [ngValue]="null" disabled>— Select Room —</option>
                    @for (r of rooms(); track r.roomId) {
                      <option [ngValue]="r.roomId">Room {{ r.roomNumber }} ({{ r.roomType }})</option>
                    }
                  </select>
                  <div class="invalid-feedback">Please select a room (create a Room first if none exist).</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Bed Type</label>
                  <input type="text" class="form-control hms-input" formControlName="bedType"
                    placeholder="e.g. Standard, Fowler, ICU">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Status</label>
                  <select class="form-select hms-input" formControlName="status">
                    @for (s of bedStatuses; track s) { <option [value]="s">{{ s }}</option> }
                  </select>
                </div>
                <div class="col-12">
                  <label class="form-label fw-medium">Daily Charge (৳)</label>
                  <input type="number" class="form-control hms-input" formControlName="dailyChargeAmount" min="0">
                </div>
              </div>
              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-gradient" [disabled]="saving()">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> } Save Bed
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: ['.clickable-card { cursor: pointer; transition: transform 0.15s; } .clickable-card:hover { transform: translateY(-2px); }'],
})
export class BedList implements OnInit {
  private svc = inject(WardService);
  private auth = inject(AuthService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  @ViewChild('modalRef') modalRef!: ElementRef;

  beds = signal<Bed[]>([]);
  rooms = signal<RoomOverview[]>([]);
  loading = signal(true);
  saving = signal(false);
  search = signal('');
  statusFilter = signal('');
  page = signal(1);
  pageSize = 12;
  editing = signal<Bed | null>(null);
  readonly bedStatuses = BED_STATUSES;

  isAdmin = computed(() => this.auth.hasRole('Admin'));

  statusLabel(s: string | number | undefined): string {
    if (s === undefined || s === null) return 'Available';
    if (typeof s === 'number') return BED_STATUSES[s] ?? 'Available';
    return s;
  }

  roomName(roomId: number): string {
    const r = this.rooms().find(x => x.roomId === roomId);
    return r ? `Room ${r.roomNumber} (${r.roomType})` : `Room #${roomId}`;
  }

  filtered = computed(() => {
    const t = this.search().toLowerCase();
    const s = this.statusFilter();
    return this.beds().filter((b: Bed) =>
      (!t || b.bedNumber.toLowerCase().includes(t)) &&
      (!s || this.statusLabel(b.status) === s)
    );
  });

  countByStatus(status: string) {
    return this.beds().filter((b: Bed) => this.statusLabel(b.status) === status).length;
  }

  form = this.fb.group({
    bedNumber: ['', Validators.required],
    roomId: [null as number | null, Validators.required],
    bedType: ['Standard'],
    status: ['Available'],
    dailyChargeAmount: [1000],
  });

  ngOnInit() {
    this.svc.getRooms().subscribe({ next: r => this.rooms.set(r ?? []), error: () => {} });
    this.load();
  }

  load() {
    this.loading.set(true);
    forkJoin([
      this.svc.getBedsByStatus('Available').pipe(catchError(() => of([]))),
      this.svc.getBedsByStatus('Occupied').pipe(catchError(() => of([]))),
      this.svc.getBedsByStatus('Maintenance').pipe(catchError(() => of([]))),
      this.svc.getBedsByStatus('Reserved').pipe(catchError(() => of([]))),
    ]).subscribe({
      next: ([avail, occ, maint, res]) => {
        const all = [...(avail ?? []), ...(occ ?? []), ...(maint ?? []), ...(res ?? [])];
        all.sort((a, b) => a.bedNumber.localeCompare(b.bedNumber));
        this.beds.set(all);
        this.loading.set(false);
      },
      error: (e: any) => { this.toast.apiError(e); this.loading.set(false); },
    });
  }

  inv(c: string) { const f = this.form.get(c); return f?.invalid && (f.touched || f.dirty); }

  onRoomSelect() {
    const rid = this.form.get('roomId')?.value;
    const room = this.rooms().find(r => r.roomId === Number(rid));
    if (room && room.dailyChargeAmount) {
      this.form.patchValue({ dailyChargeAmount: room.dailyChargeAmount });
    }
  }

  openCreate() {
    this.editing.set(null);
    const firstRoom = this.rooms()[0];
    this.form.reset({
      bedNumber: 'B-' + Math.floor(100 + Math.random() * 900),
      roomId: firstRoom?.roomId ?? null,
      bedType: 'Standard',
      status: 'Available',
      dailyChargeAmount: firstRoom?.dailyChargeAmount ?? 1000,
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).show();
  }

  openEdit(b: Bed) {
    this.editing.set(b);
    this.form.patchValue({
      bedNumber: b.bedNumber,
      roomId: b.roomId,
      bedType: b.bedType ?? 'Standard',
      status: this.statusLabel(b.status),
      dailyChargeAmount: b.dailyChargeAmount ?? 1000,
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).show();
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const op = this.editing()
      ? this.svc.updateBed(this.editing()!.bedId, {
          bedType: v.bedType || 'Standard',
          dailyChargeAmount: Number(v.dailyChargeAmount ?? 0),
          status: (v.status ?? 'Available') as BedStatus,
        })
      : this.svc.createBed({
          roomId: Number(v.roomId),
          bedNumber: v.bedNumber!,
          bedType: v.bedType || 'Standard',
          dailyChargeAmount: Number(v.dailyChargeAmount ?? 0),
        });
    op.subscribe({
      next: () => {
        this.toast.success(this.editing() ? 'Bed updated.' : 'Bed created.');
        this.saving.set(false);
        (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).hide();
        this.load();
      },
      error: (e: any) => { this.toast.apiError(e); this.saving.set(false); },
    });
  }

  onDelete(b: Bed) {
    this.confirm.delete(`Delete Bed ${b.bedNumber}?`).then(ok => {
      if (!ok) return;
      this.svc.deleteBed(b.bedId).subscribe({
        next: () => { this.toast.success('Bed deleted.'); this.load(); },
        error: (e) => this.toast.apiError(e),
      });
    });
  }
}
