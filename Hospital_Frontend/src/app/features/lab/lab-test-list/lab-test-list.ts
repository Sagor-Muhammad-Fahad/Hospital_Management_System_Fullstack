import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LabService, LabTest, CreateLabTestDto, UpdateLabTestDto } from '../lab.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { Modal } from '../../../shared/components/modal/modal';
import { Loader } from '../../../shared/components/loader/loader';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Pagination, PaginatePipe } from '../../../shared/components/pagination/pagination';
import { FieldError, isInvalid } from '../../../shared/components/field-error/field-error';

const COMMON_CATEGORIES = [
  'Hematology',
  'Biochemistry',
  'Microbiology',
  'Immunology',
  'Pathology',
  'Radiology',
  'Serology',
  'Molecular Biology',
  'General',
];

const COMMON_SAMPLE_TYPES = [
  'Blood',
  'Serum',
  'Plasma',
  'Urine',
  'Stool',
  'Swab',
  'Sputum',
  'CSF',
  'Tissue',
  'Other',
];

@Component({
  selector: 'app-lab-test-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    DecimalPipe,
    PageHeader,
    StatusBadge,
    Modal,
    Loader,
    EmptyState,
    Pagination,
    PaginatePipe,
    FieldError,
  ],
  template: `
    <app-page-header
      title="Laboratory Test Catalog"
      subtitle="Manage diagnostic test catalog, reference ranges, specimen requirements and test charges"
      icon="bi-eyedropper"
    >
      <div class="d-flex align-items-center gap-2">
        <a routerLink="/lab/orders" class="btn btn-soft-primary">
          <i class="bi bi-card-checklist me-1"></i> Lab Orders
        </a>
        @if (canManage()) {
          <button class="btn btn-gradient" (click)="openAddModal()">
            <i class="bi bi-plus-lg me-1"></i> Add Lab Test
          </button>
        }
      </div>
    </app-page-header>

    <!-- Sub-navigation & Stats row -->
    <div class="row g-3 mb-4">
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card h-100">
          <div class="card-body d-flex align-items-center gap-3">
            <div class="stat-icon bg-primary-soft text-primary">
              <i class="bi bi-clipboard2-pulse"></i>
            </div>
            <div>
              <div class="text-muted-2 small">Total Tests</div>
              <h4 class="mb-0 fw-bold">{{ tests().length }}</h4>
            </div>
          </div>
        </div>
      </div>
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card h-100">
          <div class="card-body d-flex align-items-center gap-3">
            <div class="stat-icon bg-success-soft text-success">
              <i class="bi bi-check-circle"></i>
            </div>
            <div>
              <div class="text-muted-2 small">Active Tests</div>
              <h4 class="mb-0 fw-bold">{{ activeCount() }}</h4>
            </div>
          </div>
        </div>
      </div>
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card h-100">
          <div class="card-body d-flex align-items-center gap-3">
            <div class="stat-icon bg-info-soft text-info">
              <i class="bi bi-tags"></i>
            </div>
            <div>
              <div class="text-muted-2 small">Categories</div>
              <h4 class="mb-0 fw-bold">{{ availableCategories().length }}</h4>
            </div>
          </div>
        </div>
      </div>
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card h-100">
          <div class="card-body d-flex align-items-center gap-3">
            <div class="stat-icon bg-purple-soft text-purple">
              <i class="bi bi-cash-stack"></i>
            </div>
            <div>
              <div class="text-muted-2 small">Average Price</div>
              <h4 class="mb-0 fw-bold">৳ {{ avgPrice() | number:'1.0-0' }}</h4>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Card -->
    <div class="card hms-card">
      <div class="card-header border-0 pb-0">
        <div class="row g-2 align-items-center justify-content-between">
          <!-- Search -->
          <div class="col-md-4">
            <div class="input-group">
              <span class="input-group-text bg-transparent border-end-0 text-muted-2">
                <i class="bi bi-search"></i>
              </span>
              <input
                type="text"
                class="form-control border-start-0 ps-0"
                placeholder="Search by test name, code, sample..."
                [value]="searchTerm()"
                (input)="onSearchInput($event)"
              />
            </div>
          </div>

          <!-- Filters -->
          <div class="col-md-8 d-flex flex-wrap gap-2 justify-content-md-end">
            <!-- Category Filter -->
            <select class="form-select form-select-sm w-auto" [value]="selectedCategory()" (change)="onCategoryChange($event)">
              <option value="">All Categories</option>
              @for (cat of availableCategories(); track cat) {
                <option [value]="cat">{{ cat }}</option>
              }
            </select>

            <!-- Status Filter -->
            <select class="form-select form-select-sm w-auto" [value]="statusFilter()" (change)="onStatusChange($event)">
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>
        </div>
      </div>

      <div class="card-body p-0 mt-3">
        @if (loading()) {
          <app-loader />
        } @else if (filtered().length === 0) {
          <app-empty-state
            icon="bi-eyedropper"
            title="No Lab Tests Found"
            text="Try adjusting your search or category filter, or add a new diagnostic test."
          >
            @if (canManage()) {
              <button class="btn btn-gradient mt-2" (click)="openAddModal()">
                <i class="bi bi-plus-lg me-1"></i> Add Lab Test
              </button>
            }
          </app-empty-state>
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th scope="col" style="width: 100px;">Test Code</th>
                  <th scope="col">Test Name</th>
                  <th scope="col">Category</th>
                  <th scope="col">Sample Type</th>
                  <th scope="col">Normal Range</th>
                  <th scope="col">Turnaround</th>
                  <th scope="col" class="text-end">Price</th>
                  <th scope="col" class="text-center" style="width: 100px;">Status</th>
                  @if (canManage()) {
                    <th scope="col" class="text-end" style="width: 90px;">Action</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (test of filtered() | paginate: page() : pageSize; track test.labTestId) {
                  <tr>
                    <td>
                      <span class="badge bg-light text-dark border font-monospace">{{ test.testCode }}</span>
                    </td>
                    <td>
                      <div class="fw-semibold text-truncate" style="max-width: 240px;" [title]="test.testName">
                        {{ test.testName }}
                      </div>
                    </td>
                    <td>
                      @if (test.category) {
                        <span class="badge badge-soft-info">{{ test.category }}</span>
                      } @else {
                        <span class="text-muted-2 small">—</span>
                      }
                    </td>
                    <td>
                      @if (test.sampleType) {
                        <span class="badge badge-soft-purple">{{ test.sampleType }}</span>
                      } @else {
                        <span class="text-muted-2 small">—</span>
                      }
                    </td>
                    <td class="small">
                      @if (test.normalRangeMin !== null || test.normalRangeMax !== null) {
                        <span>{{ test.normalRangeMin ?? 0 }} – {{ test.normalRangeMax ?? 0 }} {{ test.unit ?? '' }}</span>
                      } @else {
                        <span class="text-muted-2">—</span>
                      }
                    </td>
                    <td class="small">
                      @if (test.turnaroundTimeHours) {
                        <span><i class="bi bi-clock me-1 text-muted-2"></i>{{ test.turnaroundTimeHours }} hrs</span>
                      } @else {
                        <span class="text-muted-2">—</span>
                      }
                    </td>
                    <td class="text-end fw-semibold">
                      ৳ {{ test.price | number:'1.2-2' }}
                    </td>
                    <td class="text-center">
                      <app-status-badge [status]="test.isActive" />
                    </td>
                    @if (canManage()) {
                      <td class="text-end">
                        <button
                          type="button"
                          class="btn btn-sm btn-icon btn-soft-secondary"
                          title="Edit Test"
                          (click)="openEditModal(test)"
                        >
                          <i class="bi bi-pencil"></i>
                        </button>
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [total]="filtered().length"
            [pageSize]="pageSize"
            [(page)]="page"
          />
        }
      </div>
    </div>

    <!-- Create / Edit Modal -->
    <app-modal
      [open]="showModal()"
      [title]="editingTest() ? 'Edit Lab Test' : 'Add New Lab Test'"
      [icon]="editingTest() ? 'bi-pencil-square' : 'bi-plus-circle'"
      size="lg"
      (closed)="closeModal()"
    >
      <form [formGroup]="form" (ngSubmit)="saveTest()">
        <div class="row g-3">
          <div class="col-md-8">
            <label class="form-label fw-medium">Test Name <span class="text-danger">*</span></label>
            <input
              type="text"
              class="form-control"
              formControlName="testName"
              placeholder="e.g. Complete Blood Count (CBC)"
              [class.is-invalid]="invalid(form.controls.testName)"
            />
            <app-field-error [control]="form.controls.testName" />
          </div>

          <div class="col-md-4">
            <label class="form-label fw-medium">Test Code <span class="text-danger">*</span></label>
            <input
              type="text"
              class="form-control"
              formControlName="testCode"
              placeholder="e.g. CBC001"
              [class.is-invalid]="invalid(form.controls.testCode)"
              [readonly]="!!editingTest()"
            />
            <app-field-error [control]="form.controls.testCode" />
          </div>

          <div class="col-md-6">
            <label class="form-label fw-medium">Category</label>
            <input
              type="text"
              list="categoryList"
              class="form-control"
              formControlName="category"
              placeholder="Select or enter category"
            />
            <datalist id="categoryList">
              @for (cat of defaultCategories; track cat) {
                <option [value]="cat"></option>
              }
            </datalist>
          </div>

          <div class="col-md-6">
            <label class="form-label fw-medium">Sample Type</label>
            <input
              type="text"
              list="sampleList"
              class="form-control"
              formControlName="sampleType"
              placeholder="e.g. Blood, Urine, Serum"
            />
            <datalist id="sampleList">
              @for (sample of defaultSampleTypes; track sample) {
                <option [value]="sample"></option>
              }
            </datalist>
          </div>

          <div class="col-md-4">
            <label class="form-label fw-medium">Price (৳) <span class="text-danger">*</span></label>
            <input
              type="number"
              step="0.01"
              class="form-control"
              formControlName="price"
              placeholder="0.00"
              [class.is-invalid]="invalid(form.controls.price)"
            />
            <app-field-error [control]="form.controls.price" />
          </div>

          <div class="col-md-4">
            <label class="form-label fw-medium">Turnaround Time (Hours)</label>
            <input
              type="number"
              class="form-control"
              formControlName="turnaroundTimeHours"
              placeholder="e.g. 24"
            />
          </div>

          <div class="col-md-4">
            <label class="form-label fw-medium">Unit</label>
            <input
              type="text"
              class="form-control"
              formControlName="unit"
              placeholder="e.g. g/dL, mg/dL, /µL"
            />
          </div>

          <div class="col-md-6">
            <label class="form-label fw-medium">Normal Range Min</label>
            <input
              type="number"
              step="any"
              class="form-control"
              formControlName="normalRangeMin"
              placeholder="Minimum normal value"
            />
          </div>

          <div class="col-md-6">
            <label class="form-label fw-medium">Normal Range Max</label>
            <input
              type="number"
              step="any"
              class="form-control"
              formControlName="normalRangeMax"
              placeholder="Maximum normal value"
            />
          </div>

          @if (editingTest()) {
            <div class="col-12">
              <div class="form-check form-switch mt-2">
                <input class="form-check-input" type="checkbox" id="isActiveCheck" formControlName="isActive" />
                <label class="form-check-label fw-medium" for="isActiveCheck">
                  Active (Available for ordering)
                </label>
              </div>
            </div>
          }
        </div>
      </form>

      <div modal-footer>
        <button type="button" class="btn btn-light" (click)="closeModal()">Cancel</button>
        <button
          type="button"
          class="btn btn-gradient"
          (click)="saveTest()"
          [disabled]="saving()"
        >
          @if (saving()) {
            <span class="spinner-border spinner-border-sm me-1"></span> Saving...
          } @else {
            <i class="bi bi-check2 me-1"></i> {{ editingTest() ? 'Update Test' : 'Create Test' }}
          }
        </button>
      </div>
    </app-modal>
  `,
  styles: [`
    .stat-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: grid;
      place-items: center;
      font-size: 1.4rem;
    }
    .bg-primary-soft { background: rgba(13, 110, 253, 0.12); }
    .bg-success-soft { background: rgba(25, 135, 84, 0.12); }
    .bg-info-soft { background: rgba(13, 202, 240, 0.12); }
    .bg-purple-soft { background: rgba(111, 66, 193, 0.12); }
    .text-purple { color: #6f42c1; }
    .badge-soft-purple { background: rgba(111, 66, 193, 0.15); color: #6f42c1; }
  `],
})
export class LabTestList implements OnInit {
  private labService = inject(LabService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  readonly defaultCategories = COMMON_CATEGORIES;
  readonly defaultSampleTypes = COMMON_SAMPLE_TYPES;
  readonly invalid = isInvalid;
  readonly pageSize = 10;

  // Signals
  readonly tests = signal<LabTest[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly searchTerm = signal('');
  readonly selectedCategory = signal('');
  readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  readonly page = signal(1);

  // Modal State
  readonly showModal = signal(false);
  readonly editingTest = signal<LabTest | null>(null);

  // Permissions
  readonly canManage = computed(() => this.auth.hasRole('Admin', 'LabTechnician'));

  // Reactive Form
  readonly form = this.fb.group({
    testName: ['', [Validators.required, Validators.maxLength(150)]],
    testCode: ['', [Validators.required, Validators.maxLength(20)]],
    category: [''],
    sampleType: [''],
    price: [0, [Validators.required, Validators.min(0)]],
    normalRangeMin: [null as number | null],
    normalRangeMax: [null as number | null],
    unit: [''],
    turnaroundTimeHours: [null as number | null],
    isActive: [true],
  });

  // Computed state
  readonly availableCategories = computed(() => {
    const set = new Set<string>();
    for (const t of this.tests()) {
      if (t.category) set.add(t.category);
    }
    return Array.from(set).sort();
  });

  readonly activeCount = computed(() => this.tests().filter((t) => t.isActive).length);

  readonly avgPrice = computed(() => {
    const list = this.tests();
    if (!list.length) return 0;
    const sum = list.reduce((acc, cur) => acc + (Number(cur.price) || 0), 0);
    return sum / list.length;
  });

  readonly filtered = computed(() => {
    let list = this.tests();
    const term = this.searchTerm().trim().toLowerCase();
    const cat = this.selectedCategory();
    const status = this.statusFilter();

    if (term) {
      list = list.filter(
        (t) =>
          t.testName.toLowerCase().includes(term) ||
          t.testCode.toLowerCase().includes(term) ||
          (t.category && t.category.toLowerCase().includes(term)) ||
          (t.sampleType && t.sampleType.toLowerCase().includes(term)),
      );
    }

    if (cat) {
      list = list.filter((t) => t.category === cat);
    }

    if (status === 'active') {
      list = list.filter((t) => t.isActive);
    } else if (status === 'inactive') {
      list = list.filter((t) => !t.isActive);
    }

    return list;
  });

  ngOnInit(): void {
    this.loadTests();
  }

  loadTests(): void {
    this.loading.set(true);
    this.labService.getTests().subscribe({
      next: (data) => {
        this.tests.set(data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.apiError(err, 'Failed to load lab tests');
      },
    });
  }

  onSearchInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchTerm.set(val);
    this.page.set(1);
  }

  onCategoryChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.selectedCategory.set(val);
    this.page.set(1);
  }

  onStatusChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value as 'all' | 'active' | 'inactive';
    this.statusFilter.set(val);
    this.page.set(1);
  }

  openAddModal(): void {
    this.editingTest.set(null);
    this.form.reset({
      testName: '',
      testCode: '',
      category: '',
      sampleType: '',
      price: 0,
      normalRangeMin: null,
      normalRangeMax: null,
      unit: '',
      turnaroundTimeHours: 24,
      isActive: true,
    });
    this.showModal.set(true);
  }

  openEditModal(test: LabTest): void {
    this.editingTest.set(test);
    this.form.reset({
      testName: test.testName,
      testCode: test.testCode,
      category: test.category ?? '',
      sampleType: test.sampleType ?? '',
      price: test.price,
      normalRangeMin: test.normalRangeMin ?? null,
      normalRangeMax: test.normalRangeMax ?? null,
      unit: test.unit ?? '',
      turnaroundTimeHours: test.turnaroundTimeHours ?? null,
      isActive: test.isActive,
    });
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.editingTest.set(null);
  }

  saveTest(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const val = this.form.getRawValue();
    const editing = this.editingTest();
    this.saving.set(true);

    if (editing) {
      const dto: UpdateLabTestDto = {
        testName: val.testName!,
        category: val.category || undefined,
        sampleType: val.sampleType || undefined,
        price: Number(val.price),
        normalRangeMin: val.normalRangeMin !== null ? Number(val.normalRangeMin) : null,
        normalRangeMax: val.normalRangeMax !== null ? Number(val.normalRangeMax) : null,
        unit: val.unit || undefined,
        turnaroundTimeHours: val.turnaroundTimeHours !== null ? Number(val.turnaroundTimeHours) : null,
        isActive: val.isActive ?? true,
      };

      this.labService.updateTest(editing.labTestId, dto).subscribe({
        next: () => {
          this.saving.set(false);
          this.toast.success('Lab test updated successfully');
          this.closeModal();
          this.loadTests();
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.apiError(err, 'Failed to update lab test');
        },
      });
    } else {
      const dto: CreateLabTestDto = {
        testName: val.testName!,
        testCode: val.testCode!,
        category: val.category || undefined,
        sampleType: val.sampleType || undefined,
        price: Number(val.price),
        normalRangeMin: val.normalRangeMin !== null ? Number(val.normalRangeMin) : null,
        normalRangeMax: val.normalRangeMax !== null ? Number(val.normalRangeMax) : null,
        unit: val.unit || undefined,
        turnaroundTimeHours: val.turnaroundTimeHours !== null ? Number(val.turnaroundTimeHours) : null,
      };

      this.labService.createTest(dto).subscribe({
        next: () => {
          this.saving.set(false);
          this.toast.success('Lab test created successfully');
          this.closeModal();
          this.loadTests();
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.apiError(err, 'Failed to create lab test');
        },
      });
    }
  }
}
