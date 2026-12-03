import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  LabService,
  LabOrderSummary,
  LabTest,
  PatientLookup,
  DoctorLookup,
  CreateLabOrderDto,
  CreateLabResultDto,
  LabOrderItem,
} from '../lab.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { Modal } from '../../../shared/components/modal/modal';
import { Loader } from '../../../shared/components/loader/loader';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Pagination, PaginatePipe } from '../../../shared/components/pagination/pagination';
import { FieldError, isInvalid } from '../../../shared/components/field-error/field-error';

@Component({
  selector: 'app-lab-order-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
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
      title="Laboratory Orders"
      subtitle="Track diagnostic orders, collect samples, and upload laboratory test results"
      icon="bi-card-checklist"
    >
      <div class="d-flex align-items-center gap-2">
        <a routerLink="/lab" class="btn btn-soft-secondary">
          <i class="bi bi-eyedropper me-1"></i> Test Catalog
        </a>
        @if (canCreateOrder()) {
          <button class="btn btn-gradient" (click)="openCreateOrderModal()">
            <i class="bi bi-plus-lg me-1"></i> New Lab Order
          </button>
        }
      </div>
    </app-page-header>

    <!-- Stats Row -->
    <div class="row g-3 mb-4">
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card h-100">
          <div class="card-body d-flex align-items-center gap-3">
            <div class="stat-icon bg-primary-soft text-primary">
              <i class="bi bi-journal-medical"></i>
            </div>
            <div>
              <div class="text-muted-2 small">Total Orders</div>
              <h4 class="mb-0 fw-bold">{{ orders().length }}</h4>
            </div>
          </div>
        </div>
      </div>
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card h-100">
          <div class="card-body d-flex align-items-center gap-3">
            <div class="stat-icon bg-warning-soft text-warning">
              <i class="bi bi-hourglass-split"></i>
            </div>
            <div>
              <div class="text-muted-2 small">Pending / In Progress</div>
              <h4 class="mb-0 fw-bold">{{ pendingCount() }}</h4>
            </div>
          </div>
        </div>
      </div>
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card h-100">
          <div class="card-body d-flex align-items-center gap-3">
            <div class="stat-icon bg-success-soft text-success">
              <i class="bi bi-check2-all"></i>
            </div>
            <div>
              <div class="text-muted-2 small">Completed Orders</div>
              <h4 class="mb-0 fw-bold">{{ completedCount() }}</h4>
            </div>
          </div>
        </div>
      </div>
      <div class="col-sm-6 col-xl-3">
        <div class="card hms-card h-100">
          <div class="card-body d-flex align-items-center gap-3">
            <div class="stat-icon bg-danger-soft text-danger">
              <i class="bi bi-credit-card"></i>
            </div>
            <div>
              <div class="text-muted-2 small">Unpaid Orders</div>
              <h4 class="mb-0 fw-bold">{{ unpaidCount() }}</h4>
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
                placeholder="Search order code, patient, doctor..."
                [value]="searchTerm()"
                (input)="onSearchInput($event)"
              />
            </div>
          </div>

          <!-- Filters -->
          <div class="col-md-8 d-flex flex-wrap gap-2 justify-content-md-end">
            <!-- Status Filter -->
            <select class="form-select form-select-sm w-auto" [value]="statusFilter()" (change)="onStatusFilterChange($event)">
              <option value="all">All Statuses</option>
              <option value="Ordered">Ordered</option>
              <option value="SampleCollected">Sample Collected</option>
              <option value="InProgress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            <!-- Payment Filter -->
            <select class="form-select form-select-sm w-auto" [value]="paymentFilter()" (change)="onPaymentFilterChange($event)">
              <option value="all">All Payments</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </div>
        </div>
      </div>

      <div class="card-body p-0 mt-3">
        @if (loading()) {
          <app-loader />
        } @else if (filtered().length === 0) {
          <app-empty-state
            icon="bi-card-checklist"
            title="No Lab Orders Found"
            text="No laboratory orders match your search criteria."
          >
            @if (canCreateOrder()) {
              <button class="btn btn-gradient mt-2" (click)="openCreateOrderModal()">
                <i class="bi bi-plus-lg me-1"></i> Create Lab Order
              </button>
            }
          </app-empty-state>
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="table-light">
                <tr>
                  <th scope="col" style="width: 140px;">Order Code</th>
                  <th scope="col">Date</th>
                  <th scope="col">Patient Info</th>
                  <th scope="col">Doctor</th>
                  <th scope="col">Total / Payment</th>
                  <th scope="col" class="text-center" style="width: 140px;">Status</th>
                  <th scope="col" class="text-end" style="width: 180px;">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (order of filtered() | paginate: page() : pageSize; track order.labOrderId) {
                  <tr>
                    <td>
                      <a [routerLink]="['/lab/orders', order.labOrderId]" class="fw-bold font-monospace text-primary text-decoration-none">
                        {{ order.labOrderCode }}
                      </a>
                    </td>
                    <td class="small text-muted-2">
                      {{ order.orderDate | date:'MMM d, y, h:mm a' }}
                    </td>
                    <td>
                      <div class="fw-semibold">{{ cleanName(order.patientName) }}</div>
                      <div class="small text-muted-2 font-monospace">{{ order.patientCode }}</div>
                    </td>
                    <td>
                      <div class="text-truncate" style="max-width: 180px;">
                        <i class="bi bi-person-badge me-1 text-muted-2"></i>{{ formatDoctorName(order.doctorName) || '—' }}
                      </div>
                    </td>
                    <td>
                      <div class="fw-semibold">৳ {{ order.totalAmount | number:'1.2-2' }}</div>
                      <div>
                        @if (order.isPaid) {
                          <span class="badge badge-soft-success">Paid</span>
                        } @else {
                          <span class="badge badge-soft-danger">Unpaid</span>
                          @if (canMarkPaid()) {
                            <button
                              type="button"
                              class="btn btn-link btn-sm p-0 ms-1 text-success text-decoration-none"
                              title="Mark as Paid"
                              (click)="markPaid(order)"
                            >
                              <i class="bi bi-check-circle-fill"></i>
                            </button>
                          }
                        }
                      </div>
                    </td>
                    <td class="text-center">
                      <app-status-badge [status]="order.status" />
                    </td>
                    <td class="text-end">
                      <div class="d-flex justify-content-end gap-1">
                        <!-- View Detail Button -->
                        <a
                          [routerLink]="['/lab/orders', order.labOrderId]"
                          class="btn btn-sm btn-icon btn-soft-primary"
                          title="View Details & Results"
                        >
                          <i class="bi bi-eye"></i>
                        </a>

                        <!-- Mark Paid Button in Actions -->
                        @if (!order.isPaid && canMarkPaid()) {
                          <button
                            type="button"
                            class="btn btn-sm btn-soft-success"
                            title="Confirm Lab Payment"
                            (click)="markPaid(order)"
                          >
                            <i class="bi bi-cash-coin me-1"></i> Mark Paid
                          </button>
                        }

                        <!-- Lab Tech Actions -->
                        @if (canUploadResult()) {
                          @if (isOrdered(order.status)) {
                            <button
                              type="button"
                              class="btn btn-sm btn-soft-purple"
                              title="Collect Sample"
                              (click)="updateStatus(order, 'SampleCollected')"
                            >
                              <i class="bi bi-droplet-half me-1"></i> Collect
                            </button>
                          } @else if (isSampleCollected(order.status)) {
                            <button
                              type="button"
                              class="btn btn-sm btn-soft-info"
                              title="Start Processing"
                              (click)="updateStatus(order, 'InProgress')"
                            >
                              <i class="bi bi-play-circle me-1"></i> Process
                            </button>
                          } @else if (isInProgress(order.status)) {
                            <button
                              type="button"
                              class="btn btn-sm btn-soft-success"
                              title="Enter Result"
                              (click)="openResultModal(order)"
                            >
                              <i class="bi bi-journal-plus me-1"></i> Result
                            </button>
                          }
                        }
                      </div>
                    </td>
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

    <!-- Create Lab Order Modal -->
    <app-modal
      [open]="showCreateModal()"
      title="Create New Lab Order"
      icon="bi-file-earmark-medical"
      size="lg"
      (closed)="closeCreateModal()"
    >
      <form [formGroup]="createOrderForm" (ngSubmit)="submitCreateOrder()">
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label fw-medium">Patient <span class="text-danger">*</span></label>
            <select
              class="form-select"
              formControlName="patientId"
              [class.is-invalid]="invalid(createOrderForm.controls.patientId)"
            >
              <option [value]="null" disabled>Select Patient</option>
              @for (p of patients(); track p.patientId) {
                <option [value]="p.patientId">
                  {{ cleanName(p.firstName + ' ' + p.lastName) }} ({{ p.patientCode }})
                </option>
              }
            </select>
            <app-field-error [control]="createOrderForm.controls.patientId" />
          </div>

          <div class="col-md-6">
            <label class="form-label fw-medium">Referring Doctor <span class="text-danger">*</span></label>
            <select
              class="form-select"
              formControlName="doctorId"
              [class.is-invalid]="invalid(createOrderForm.controls.doctorId)"
            >
              <option [value]="null" disabled>Select Doctor</option>
              @for (d of doctors(); track d.doctorId) {
                <option [value]="d.doctorId">
                  {{ formatDoctorName(d.firstName + ' ' + d.lastName) }} ({{ d.specialization || d.designation || 'General' }})
                </option>
              }
            </select>
            <app-field-error [control]="createOrderForm.controls.doctorId" />
          </div>

          <div class="col-12">
            <label class="form-label fw-medium d-flex justify-content-between align-items-center">
              <span>Select Diagnostic Tests <span class="text-danger">*</span></span>
              <span class="badge badge-soft-primary">{{ selectedTestIds().length }} selected</span>
            </label>

            <!-- Test search in modal -->
            <input
              type="text"
              class="form-control form-control-sm mb-2"
              placeholder="Search tests catalog..."
              [value]="testFilterTerm()"
              (input)="testFilterTerm.set($any($event.target).value)"
            />

            <div class="test-selection-box border rounded p-2" style="max-height: 220px; overflow-y: auto;">
              @for (test of modalCatalogTests(); track test.labTestId) {
                <div class="form-check py-1 px-3 border-bottom d-flex align-items-center justify-content-between">
                  <div>
                    <input
                      class="form-check-input me-2"
                      type="checkbox"
                      [id]="'testCheck-' + test.labTestId"
                      [checked]="selectedTestIds().includes(test.labTestId)"
                      (change)="toggleTestSelection(test.labTestId)"
                    />
                    <label class="form-check-label user-select-none" [for]="'testCheck-' + test.labTestId">
                      <span class="fw-medium">{{ test.testName }}</span>
                      <span class="badge bg-light text-dark border ms-1 font-monospace small">{{ test.testCode }}</span>
                      @if (test.category) {
                        <span class="badge badge-soft-info ms-1 small">{{ test.category }}</span>
                      }
                    </label>
                  </div>
                  <div class="fw-semibold text-end">
                    ৳ {{ test.price | number:'1.2-2' }}
                  </div>
                </div>
              }
            </div>
            @if (selectedTestIds().length === 0 && createOrderForm.touched) {
              <div class="text-danger small mt-1">Please select at least one lab test.</div>
            }
          </div>

          <!-- Total summary -->
          <div class="col-12">
            <div class="p-3 bg-light rounded d-flex justify-content-between align-items-center">
              <span class="fw-semibold">Total Order Amount:</span>
              <span class="fs-5 fw-bold text-primary">৳ {{ calculatedTotal() | number:'1.2-2' }}</span>
            </div>
          </div>
        </div>
      </form>

      <div modal-footer>
        <button type="button" class="btn btn-light" (click)="closeCreateModal()">Cancel</button>
        <button
          type="button"
          class="btn btn-gradient"
          (click)="submitCreateOrder()"
          [disabled]="submittingOrder() || selectedTestIds().length === 0"
        >
          @if (submittingOrder()) {
            <span class="spinner-border spinner-border-sm me-1"></span> Creating...
          } @else {
            <i class="bi bi-check2 me-1"></i> Place Order
          }
        </button>
      </div>
    </app-modal>

    <!-- Upload/Record Lab Result Modal -->
    <app-modal
      [open]="showResultModal()"
      title="Record Lab Result"
      icon="bi-journal-check"
      size="md"
      (closed)="closeResultModal()"
    >
      @if (selectedOrderForResults()) {
        <div class="mb-3 p-2 bg-light rounded small">
          <div class="fw-bold text-primary">{{ selectedOrderForResults()?.labOrderCode }}</div>
          <div>Patient: {{ cleanName(selectedOrderForResults()?.patientName) }} ({{ selectedOrderForResults()?.patientCode }})</div>
        </div>

        <form [formGroup]="resultForm" (ngSubmit)="submitResult()">
          <div class="row g-3">
            <div class="col-12">
              <label class="form-label fw-medium">Test <span class="text-danger">*</span></label>
              <select
                class="form-select"
                formControlName="labTestId"
                [class.is-invalid]="invalid(resultForm.controls.labTestId)"
              >
                <option [value]="null" disabled>Select Order Test</option>
                @for (item of selectedOrderItems(); track item.labOrderItemId) {
                  <option [value]="item.labTestId">
                    {{ item.testName || ('Test #' + item.labTestId) }} (Status: {{ item.status }})
                  </option>
                }
              </select>
              <app-field-error [control]="resultForm.controls.labTestId" />
            </div>

            <div class="col-12">
              <label class="form-label fw-medium">Result Value <span class="text-danger">*</span></label>
              <input
                type="text"
                class="form-control"
                formControlName="resultValue"
                placeholder="e.g. 13.5, Negative, 120 mg/dL"
                [class.is-invalid]="invalid(resultForm.controls.resultValue)"
              />
              <app-field-error [control]="resultForm.controls.resultValue" />
            </div>

            <div class="col-12">
              <label class="form-label fw-medium">Result Notes / Observations</label>
              <textarea
                class="form-control"
                rows="3"
                formControlName="resultNotes"
                placeholder="Additional notes or clinical impressions..."
              ></textarea>
            </div>

            <div class="col-12">
              <div class="form-check form-switch">
                <input class="form-check-input" type="checkbox" id="isAbnormalCheck" formControlName="isAbnormal" />
                <label class="form-check-label fw-medium text-danger" for="isAbnormalCheck">
                  <i class="bi bi-exclamation-triangle-fill me-1"></i> Flag as Abnormal Result
                </label>
              </div>
            </div>
          </div>
        </form>
      }

      <div modal-footer>
        <button type="button" class="btn btn-light" (click)="closeResultModal()">Cancel</button>
        <button
          type="button"
          class="btn btn-gradient"
          (click)="submitResult()"
          [disabled]="submittingResult()"
        >
          @if (submittingResult()) {
            <span class="spinner-border spinner-border-sm me-1"></span> Saving...
          } @else {
            <i class="bi bi-check2 me-1"></i> Save Result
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
    .bg-warning-soft { background: rgba(255, 193, 7, 0.15); }
    .bg-success-soft { background: rgba(25, 135, 84, 0.12); }
    .bg-danger-soft { background: rgba(220, 53, 69, 0.12); }
    .bg-purple-soft { background: rgba(111, 66, 193, 0.12); }
    .btn-soft-purple { background: rgba(111, 66, 193, 0.15); color: #6f42c1; border: none; }
    .btn-soft-purple:hover { background: #6f42c1; color: #fff; }
  `],
})
export class LabOrderList implements OnInit {
  private labService = inject(LabService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);
  private router = inject(Router);

  readonly invalid = isInvalid;
  readonly pageSize = 10;

  // State Signals
  readonly orders = signal<LabOrderSummary[]>([]);
  readonly catalogTests = signal<LabTest[]>([]);
  readonly patients = signal<PatientLookup[]>([]);
  readonly doctors = signal<DoctorLookup[]>([]);
  readonly loading = signal(true);
  readonly searchTerm = signal('');
  readonly statusFilter = signal('all');
  readonly paymentFilter = signal<'all' | 'paid' | 'unpaid'>('all');
  readonly page = signal(1);

  // Create Order Modal State
  readonly showCreateModal = signal(false);
  readonly submittingOrder = signal(false);
  readonly selectedTestIds = signal<number[]>([]);
  readonly testFilterTerm = signal('');

  // Result Entry Modal State
  readonly showResultModal = signal(false);
  readonly submittingResult = signal(false);
  readonly selectedOrderForResults = signal<LabOrderSummary | null>(null);
  readonly selectedOrderItems = signal<LabOrderItem[]>([]);

  // Permissions
  readonly canCreateOrder = computed(() => this.auth.hasRole('Admin', 'Doctor'));
  readonly canUploadResult = computed(() => this.auth.hasRole('Admin', 'LabTechnician'));
  readonly canMarkPaid = computed(() => this.auth.hasRole('Admin', 'Receptionist', 'Accountant', 'LabTechnician'));

  // Reactive Forms
  readonly createOrderForm = this.fb.group({
    patientId: [null as number | null, [Validators.required]],
    doctorId: [null as number | null, [Validators.required]],
  });

  readonly resultForm = this.fb.group({
    labTestId: [null as number | null, [Validators.required]],
    resultValue: ['', [Validators.required, Validators.maxLength(100)]],
    resultNotes: ['', [Validators.maxLength(500)]],
    isAbnormal: [false],
  });

  // Computed counts
  readonly pendingCount = computed(() =>
    this.orders().filter((o) => {
      const s = String(o.status).toLowerCase();
      return s === 'ordered' || s === 'samplecollected' || s === 'inprogress' || s === '0' || s === '1' || s === '2';
    }).length,
  );

  readonly completedCount = computed(() =>
    this.orders().filter((o) => {
      const s = String(o.status).toLowerCase();
      return s === 'completed' || s === '3';
    }).length,
  );

  readonly unpaidCount = computed(() => this.orders().filter((o) => !o.isPaid).length);

  readonly modalCatalogTests = computed(() => {
    const term = this.testFilterTerm().trim().toLowerCase();
    if (!term) return this.catalogTests().filter((t) => t.isActive);
    return this.catalogTests().filter(
      (t) =>
        t.isActive &&
        (t.testName.toLowerCase().includes(term) ||
          t.testCode.toLowerCase().includes(term) ||
          (t.category && t.category.toLowerCase().includes(term))),
    );
  });

  readonly calculatedTotal = computed(() => {
    const ids = this.selectedTestIds();
    const tests = this.catalogTests();
    return tests
      .filter((t) => ids.includes(t.labTestId))
      .reduce((sum, cur) => sum + (Number(cur.price) || 0), 0);
  });

  readonly filtered = computed(() => {
    let list = this.orders();
    const term = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();
    const pay = this.paymentFilter();

    if (term) {
      list = list.filter(
        (o) =>
          o.labOrderCode.toLowerCase().includes(term) ||
          o.patientName.toLowerCase().includes(term) ||
          o.patientCode.toLowerCase().includes(term) ||
          (o.doctorName && o.doctorName.toLowerCase().includes(term)),
      );
    }

    if (status !== 'all') {
      list = list.filter((o) => {
        const os = String(o.status).toLowerCase();
        return os === status.toLowerCase();
      });
    }

    if (pay === 'paid') {
      list = list.filter((o) => o.isPaid);
    } else if (pay === 'unpaid') {
      list = list.filter((o) => !o.isPaid);
    }

    return list;
  });

  ngOnInit(): void {
    this.loadOrders();
    this.loadCatalogAndLookups();
  }

  loadOrders(): void {
    this.loading.set(true);
    this.labService.getPendingOrders().subscribe({
      next: (data) => { this.orders.set(data ?? []); this.loading.set(false); },
      error: (err) => { this.loading.set(false); this.toast.apiError(err, 'Failed to load laboratory orders'); },
    });
  }

  loadCatalogAndLookups(): void {
    this.labService.getTests().subscribe({
      next: (tests) => this.catalogTests.set(tests ?? []),
      error: () => {},
    });

    if (this.canCreateOrder()) {
      this.labService.getPatients().subscribe({
        next: (pts) => this.patients.set(pts ?? []),
        error: () => {},
      });
      this.labService.getAvailableDoctors().subscribe({
        next: (docs) => this.doctors.set(docs ?? []),
        error: () => {},
      });
    }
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

  onSearchInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchTerm.set(val);
    this.page.set(1);
  }

  onStatusFilterChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.statusFilter.set(val);
    this.page.set(1);
  }

  onPaymentFilterChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value as 'all' | 'paid' | 'unpaid';
    this.paymentFilter.set(val);
    this.page.set(1);
  }

  isOrdered(status: string | number): boolean {
    const s = String(status).toLowerCase();
    return s === 'ordered' || s === '0';
  }

  isSampleCollected(status: string | number): boolean {
    const s = String(status).toLowerCase();
    return s === 'samplecollected' || s === '1';
  }

  isInProgress(status: string | number): boolean {
    const s = String(status).toLowerCase();
    return s === 'inprogress' || s === '2';
  }

  isCompleted(status: string | number): boolean {
    const s = String(status).toLowerCase();
    return s === 'completed' || s === '3';
  }

  updateStatus(order: LabOrderSummary, nextStatus: string): void {
    this.labService.updateOrderStatus(order.labOrderId, nextStatus).subscribe({
      next: () => {
        this.toast.success(`Order status updated to ${nextStatus}`);
        this.loadOrders();
      },
      error: (err) => {
        this.toast.apiError(err, 'Failed to update order status');
      },
    });
  }

  markPaid(order: LabOrderSummary): void {
    this.labService.markOrderPaid(order.labOrderId).subscribe({
      next: () => {
        this.toast.success('Order marked as paid');
        this.loadOrders();
      },
      error: (err) => {
        this.toast.apiError(err, 'Failed to update payment status');
      },
    });
  }

  // ── Create Order Modal ─────────────────────────────────────────────
  openCreateOrderModal(): void {
    this.selectedTestIds.set([]);
    this.testFilterTerm.set('');
    this.createOrderForm.reset({
      patientId: null,
      doctorId: null,
    });
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  toggleTestSelection(testId: number): void {
    const cur = this.selectedTestIds();
    if (cur.includes(testId)) {
      this.selectedTestIds.set(cur.filter((id) => id !== testId));
    } else {
      this.selectedTestIds.set([...cur, testId]);
    }
  }

  submitCreateOrder(): void {
    if (this.createOrderForm.invalid || this.selectedTestIds().length === 0) {
      this.createOrderForm.markAllAsTouched();
      return;
    }

    const val = this.createOrderForm.getRawValue();
    const orderCode = 'LO' + Math.floor(100000 + Math.random() * 900000);
    const dto: CreateLabOrderDto = {
      labOrderCode: orderCode,
      patientId: Number(val.patientId),
      doctorId: Number(val.doctorId),
      testIds: this.selectedTestIds(),
    };

    this.submittingOrder.set(true);
    this.labService.createOrder(dto).subscribe({
      next: (res) => {
        this.submittingOrder.set(false);
        this.toast.success(res.message || 'Lab order placed successfully');
        this.closeCreateModal();
        this.loadOrders();
      },
      error: (err) => {
        this.submittingOrder.set(false);
        this.toast.apiError(err, 'Failed to create lab order');
      },
    });
  }

  // ── Result Upload Modal ───────────────────────────────────────────
  openResultModal(order: LabOrderSummary): void {
    this.selectedOrderForResults.set(order);
    this.selectedOrderItems.set([]);
    this.resultForm.reset({
      labTestId: null,
      resultValue: '',
      resultNotes: '',
      isAbnormal: false,
    });

    // Fetch order details to get items
    this.labService.getOrderById(order.labOrderId).subscribe({
      next: (res) => {
        this.selectedOrderItems.set(res.items ?? []);
        if (res.items?.length) {
          this.resultForm.patchValue({ labTestId: res.items[0].labTestId });
        }
        this.showResultModal.set(true);
      },
      error: (err) => {
        this.toast.apiError(err, 'Failed to fetch order details');
      },
    });
  }

  closeResultModal(): void {
    this.showResultModal.set(false);
    this.selectedOrderForResults.set(null);
  }

  submitResult(): void {
    if (this.resultForm.invalid) {
      this.resultForm.markAllAsTouched();
      return;
    }

    const order = this.selectedOrderForResults();
    if (!order) return;

    const val = this.resultForm.getRawValue();
    const dto: CreateLabResultDto = {
      labOrderId: order.labOrderId,
      labTestId: Number(val.labTestId),
      resultValue: val.resultValue!,
      resultNotes: val.resultNotes || undefined,
      isAbnormal: !!val.isAbnormal,
    };

    this.submittingResult.set(true);
    this.labService.createResult(dto).subscribe({
      next: (res) => {
        this.submittingResult.set(false);
        this.toast.success(res.message || 'Lab result recorded successfully');
        this.closeResultModal();
        this.loadOrders();
      },
      error: (err) => {
        this.submittingResult.set(false);
        this.toast.apiError(err, 'Failed to record lab result');
      },
    });
  }
}
