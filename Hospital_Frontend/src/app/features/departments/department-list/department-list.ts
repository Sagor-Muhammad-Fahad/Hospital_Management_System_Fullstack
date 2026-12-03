import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PaginatePipe, Pagination } from '../../../shared/components/pagination/pagination';
import { Doctor, DoctorsService } from '../../doctors/doctors.service';
import { Department, DepartmentsService } from '../departments.service';

@Component({
  selector: 'app-department-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, PageHeader, Pagination, PaginatePipe, Loader, EmptyState],
  template: `
    <app-page-header title="Departments" subtitle="Manage hospital departments" icon="bi-building">
      @if (isAdmin()) {
        <button class="btn btn-gradient d-flex align-items-center gap-2" (click)="openCreate()">
          <i class="bi bi-plus-circle-fill"></i><span>Add Department</span>
        </button>
      }
    </app-page-header>

    <div class="hms-card mb-4 p-3">
      <div class="row g-3 align-items-center">
        <div class="col-md-5">
          <div class="input-group">
            <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-muted"></i></span>
            <input type="text" class="form-control border-start-0 ps-0" placeholder="Search departments..."
              [value]="search()" (input)="onSearch($any($event.target).value)">
          </div>
        </div>
        <div class="col-md-7 text-md-end">
          <small class="text-muted-2">{{ filtered().length }} department(s)</small>
        </div>
      </div>
    </div>

    <div class="row g-4 dept-grid-row">
      @if (loading()) {
        <app-loader [rows]="4" />
      } @else if (!filtered().length) {
        <app-empty-state icon="bi-building" title="No departments found" text="Add your first department to get started." />
      } @else {
        @for (dept of filtered() | paginate: page() : pageSize; track dept.departmentId) {
          <div class="col-12 col-md-6 col-xl-4 dept-col">
            <div class="card hms-card h-100 dept-card d-flex flex-column">
              <div class="card-body d-flex flex-column">
                <div class="d-flex align-items-start gap-3 min-w-0">
                  <div class="dept-icon rounded-3 flex-shrink-0">
                    <i class="bi bi-building fs-5"></i>
                  </div>
                  <div class="flex-grow-1 min-w-0">
                    <div class="dept-header">
                      <h6 class="dept-title">{{ dept.departmentName }}</h6>
                      <span class="badge rounded-pill dept-badge"
                            [class]="dept.isActive ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'">
                        {{ dept.isActive ? 'Active' : 'Inactive' }}
                      </span>
                    </div>
                    <code class="dept-code text-muted">DEPT-{{ dept.departmentId }}</code>
                    @if (dept.description) {
                      <p class="dept-desc text-muted-2 mt-2 mb-0">{{ dept.description }}</p>
                    }
                  </div>
                </div>
                <div class="dept-meta mt-auto pt-3 border-top d-flex flex-wrap gap-3 text-muted-2">
                  @if (dept.floorNumber !== null && dept.floorNumber !== undefined) {
                    <span class="dept-meta-item"><i class="bi bi-layers me-1"></i>Floor {{ dept.floorNumber }}</span>
                  }
                  @if (dept.headDoctorName) {
                    <span class="dept-meta-item"><i class="bi bi-person-badge me-1"></i>Head: Dr. {{ dept.headDoctorName }}</span>
                  }
                  <span class="dept-meta-item"><i class="bi bi-heart-pulse me-1"></i>{{ dept.doctorCount ?? 0 }} Doctor(s)</span>
                </div>
              </div>
              @if (isAdmin()) {
                <div class="card-footer border-0 bg-transparent pt-0 pb-3 px-3 dept-actions">
                  <button type="button" class="btn btn-sm btn-outline-primary flex-grow-1 dept-action-btn" (click)="openEdit(dept)">
                    <i class="bi bi-pencil me-1"></i>Edit
                  </button>
                  <button type="button" class="btn btn-sm btn-outline-danger dept-delete-btn" (click)="onDelete(dept)" title="Delete Department">
                    <i class="bi bi-trash3"></i>
                  </button>
                </div>
              }
            </div>
          </div>
        }
        <div class="col-12">
          <div class="hms-card">
            <app-pagination [total]="filtered().length" [pageSize]="pageSize" [(page)]="page" />
          </div>
        </div>
      }
    </div>

    <!-- Modal -->
    <div class="modal fade" #modalRef tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">{{ editing() ? 'Edit Department' : 'Add Department' }}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4">
            <form [formGroup]="form" (ngSubmit)="save()">
              <div class="row g-3">
                <div class="col-md-8">
                  <label class="form-label fw-medium">Department Name <span class="text-danger">*</span></label>
                  <input type="text" class="form-control hms-input" formControlName="departmentName"
                    placeholder="e.g. Cardiology" [class.is-invalid]="invalid('departmentName')">
                  <div class="invalid-feedback">Department name is required.</div>
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Floor Number</label>
                  <input type="number" class="form-control hms-input" formControlName="floorNumber" placeholder="e.g. 2">
                </div>
                @if (editing()) {
                  <div class="col-md-8">
                    <label class="form-label fw-medium">Head Doctor</label>
                    <select class="form-select hms-input" formControlName="headDoctorId">
                      <option [ngValue]="null">— None —</option>
                      @for (doc of doctors(); track doc.doctorId) {
                        <option [ngValue]="doc.doctorId">Dr. {{ doc.firstName }} {{ doc.lastName }} ({{ doc.doctorCode }})</option>
                      }
                    </select>
                  </div>
                  <div class="col-md-4 d-flex align-items-end">
                    <div class="form-check form-switch mb-2">
                      <input class="form-check-input" type="checkbox" id="deptActive" formControlName="isActive">
                      <label class="form-check-label fw-medium" for="deptActive">Active</label>
                    </div>
                  </div>
                }
                <div class="col-12">
                  <label class="form-label fw-medium">Description</label>
                  <textarea class="form-control hms-input" formControlName="description" rows="3"
                    placeholder="Brief description of the department..."></textarea>
                </div>
              </div>
              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-gradient" [disabled]="saving()">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> } Save Department
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap');

    :host {
      display: block;
      min-width: 0;
    }
    .min-w-0 {
      min-width: 0;
    }
    .dept-col {
      min-width: 0;
    }
    .dept-card {
      min-width: 0;
      width: 100%;
      font-family: 'Inter', 'Noto Sans Bengali', 'Hind Siliguri', system-ui, -apple-system, 'Segoe UI', sans-serif;
      word-wrap: break-word;
    }
    .dept-icon {
      width: 48px;
      height: 48px;
      display: inline-grid;
      place-items: center;
      background: var(--hms-gradient);
      color: #fff;
    }
    .dept-header {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 0.35rem 0.5rem;
      margin-bottom: 0.25rem;
      min-width: 0;
    }
    .dept-title {
      font-family: 'Outfit', 'Noto Sans Bengali', 'Hind Siliguri', 'Inter', sans-serif;
      font-size: 1.02rem;
      font-weight: 700;
      line-height: 1.35;
      margin: 0;
      min-width: 0;
      max-width: 100%;
      white-space: normal;
      overflow-wrap: break-word;
      word-break: normal;
    }
    :host-context(.lang-bn) .dept-title {
      font-family: 'Noto Sans Bengali', 'Hind Siliguri', 'Outfit', sans-serif;
      line-height: 1.45;
      letter-spacing: 0;
    }
    .dept-badge {
      font-family: 'Inter', 'Noto Sans Bengali', 'Hind Siliguri', sans-serif;
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1.35;
      padding: 0.3rem 0.65rem;
      flex-shrink: 0;
      max-width: 100%;
      white-space: normal;
    }
    .dept-code {
      display: inline-block;
      font-size: 0.78rem;
      line-height: 1.35;
      overflow-wrap: break-word;
    }
    .dept-desc {
      font-size: 0.85rem;
      line-height: 1.5;
      white-space: normal;
      overflow-wrap: break-word;
      word-break: normal;
    }
    .dept-meta {
      font-size: 0.84rem;
      line-height: 1.45;
      min-width: 0;
    }
    .dept-meta-item {
      min-width: 0;
      max-width: 100%;
      white-space: normal;
      overflow-wrap: break-word;
      word-break: normal;
    }
    .dept-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
      min-width: 0;
    }
    .dept-action-btn,
    .dept-delete-btn {
      font-family: 'Inter', 'Noto Sans Bengali', 'Hind Siliguri', sans-serif;
      font-size: 0.82rem;
      font-weight: 500;
      line-height: 1.35;
      padding: 0.42rem 0.75rem;
      white-space: normal;
    }
  `],
})
export class DepartmentList implements OnInit {
  private svc = inject(DepartmentsService);
  private doctorSvc = inject(DoctorsService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);
  private fb = inject(FormBuilder);

  @ViewChild('modalRef') modalRef!: ElementRef;

  depts = signal<Department[]>([]);
  doctors = signal<Doctor[]>([]);
  loading = signal(true);
  saving = signal(false);
  search = signal('');
  page = signal(1);
  pageSize = 12;
  editing = signal<Department | null>(null);

  isAdmin = computed(() => this.auth.hasRole('Admin'));

  filtered = computed(() => {
    const t = this.search().toLowerCase();
    return this.depts().filter(d =>
      !t ||
      (d.departmentName ?? '').toLowerCase().includes(t) ||
      (d.description ?? '').toLowerCase().includes(t)
    );
  });

  form = this.fb.group({
    departmentName: ['', Validators.required],
    floorNumber: [1 as number | null],
    description: [''],
    headDoctorId: [null as number | null],
    isActive: [true],
  });

  ngOnInit() {
    this.load();
    this.doctorSvc.getAll().subscribe({ next: d => this.doctors.set(d ?? []), error: () => {} });
  }

  load() {
    this.loading.set(true);
    this.svc.getAll().subscribe({
      next: (d) => { this.depts.set(d ?? []); this.loading.set(false); },
      error: (e) => { this.toast.apiError(e); this.loading.set(false); },
    });
  }

  onSearch(v: string) { this.search.set(v); this.page.set(1); }
  invalid(c: string) { const f = this.form.get(c); return f?.invalid && (f.touched || f.dirty); }

  openCreate() {
    this.editing.set(null);
    this.form.reset({
      departmentName: '',
      floorNumber: 1,
      description: '',
      headDoctorId: null,
      isActive: true,
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).show();
  }

  openEdit(d: Department) {
    this.editing.set(d);
    this.form.patchValue({
      departmentName: d.departmentName,
      floorNumber: d.floorNumber ?? null,
      description: d.description ?? '',
      headDoctorId: d.headDoctorId ?? null,
      isActive: d.isActive ?? true,
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).show();
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const dto = {
      departmentName: v.departmentName!,
      description: v.description || null,
      floorNumber: v.floorNumber !== null && v.floorNumber !== undefined ? Number(v.floorNumber) : null,
      headDoctorId: v.headDoctorId ? Number(v.headDoctorId) : null,
      isActive: v.isActive ?? true,
    };
    const op = this.editing()
      ? this.svc.update(this.editing()!.departmentId, dto)
      : this.svc.create(dto);
    op.subscribe({
      next: () => {
        this.toast.success(this.editing() ? 'Department updated.' : 'Department created.');
        this.saving.set(false);
        (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).hide();
        this.load();
      },
      error: (e) => { this.toast.apiError(e); this.saving.set(false); },
    });
  }

  onDelete(d: Department) {
    this.confirm.delete(`Delete department "${d.departmentName}"?`).then(ok => {
      if (!ok) return;
      this.svc.delete(d.departmentId).subscribe({
        next: () => { this.toast.success('Department deleted.'); this.load(); },
        error: (e) => this.toast.apiError(e),
      });
    });
  }
}
