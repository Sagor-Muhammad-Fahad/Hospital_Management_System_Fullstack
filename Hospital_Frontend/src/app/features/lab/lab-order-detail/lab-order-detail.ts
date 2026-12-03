import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  LabService,
  LabOrderDetailResponse,
  LabOrderItem,
  LabResult,
  CreateLabResultDto,
} from '../lab.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { Modal } from '../../../shared/components/modal/modal';
import { Loader } from '../../../shared/components/loader/loader';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { FieldError, isInvalid } from '../../../shared/components/field-error/field-error';

@Component({
  selector: 'app-lab-order-detail',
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
    FieldError,
  ],
  template: `
    @if (loading()) {
      <app-loader />
    } @else if (!orderData()) {
      <app-empty-state
        icon="bi-exclamation-triangle"
        title="Lab Order Not Found"
        text="The requested lab order could not be retrieved."
      >
        <a routerLink="/lab/orders" class="btn btn-gradient mt-2">
          <i class="bi bi-arrow-left me-1"></i> Back to Orders
        </a>
      </app-empty-state>
    } @else {
      <!-- Header -->
      <app-page-header
        [title]="'Lab Order: ' + orderData()!.order.labOrderCode"
        [subtitle]="'Ordered on ' + (orderData()!.order.orderDate | date:'fullDate')"
        icon="bi-file-earmark-medical"
      >
        <div class="d-flex flex-wrap align-items-center gap-2">
          <a routerLink="/lab/orders" class="btn btn-outline-secondary">
            <i class="bi bi-arrow-left me-1"></i> Back to Orders
          </a>

          <button class="btn btn-soft-primary" (click)="printReport()">
            <i class="bi bi-printer me-1"></i> Print Report
          </button>

          @if (!orderData()!.order.isPaid && canMarkPaid()) {
            <button class="btn btn-soft-success" (click)="markPaid()">
              <i class="bi bi-credit-card me-1"></i> Mark as Paid
            </button>
          }

          @if (canManageTechnician()) {
            @if (isOrdered()) {
              <button class="btn btn-soft-purple" (click)="updateStatus('SampleCollected')">
                <i class="bi bi-droplet-half me-1"></i> Collect Sample
              </button>
            } @else if (isSampleCollected()) {
              <button class="btn btn-soft-info" (click)="updateStatus('InProgress')">
                <i class="bi bi-play-circle me-1"></i> Start Processing
              </button>
            }
            @if (hasPendingItems()) {
              <button class="btn btn-gradient" (click)="openAddResultModal()">
                <i class="bi bi-journal-plus me-1"></i> Record Result
              </button>
            }
          }
        </div>
      </app-page-header>

      <!-- Printable Area -->
      <div id="printable-lab-report">
        <!-- Status Banner -->
        <div class="card hms-card mb-4 border-0">
          <div class="card-body py-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div class="d-flex align-items-center gap-3">
              <span class="fs-6 fw-bold">Order Status:</span>
              <app-status-badge [status]="orderData()!.order.status" />
              <span class="fs-6 fw-bold ms-3">Payment:</span>
              @if (orderData()!.order.isPaid) {
                <span class="badge badge-soft-success">Paid</span>
              } @else {
                <span class="badge badge-soft-danger">Unpaid</span>
              }
            </div>

            <div class="d-flex align-items-center gap-3">
              @if (orderData()!.order.sampleCollectedAt) {
                <span class="small text-muted-2">
                  <i class="bi bi-check2-circle text-success me-1"></i>
                  Sample Collected: {{ orderData()!.order.sampleCollectedAt | date:'medium' }}
                </span>
              }
            </div>
          </div>
        </div>

        <!-- Info Cards Row -->
        <div class="row g-4 mb-4">
          <!-- Patient Details -->
          <div class="col-md-6">
            <div class="card hms-card h-100">
              <div class="card-header border-0 pb-0">
                <h6 class="fw-bold mb-0 text-muted-2 text-uppercase small">
                  <i class="bi bi-person me-1 text-primary"></i> Patient Information
                </h6>
              </div>
              <div class="card-body">
                <h4 class="fw-bold mb-1">{{ cleanName(orderData()!.order.patientName) }}</h4>
                <div class="d-flex align-items-center gap-2 mb-3">
                  <span class="badge bg-light text-dark border font-monospace">
                    {{ orderData()!.order.patientCode }}
                  </span>
                  <span class="text-muted-2 small">ID: #{{ orderData()!.order.patientId }}</span>
                </div>
                <div class="small text-muted-2">
                  @if (orderData()!.order.medicalRecordId) {
                    <div class="mb-1">
                      <span class="fw-semibold">Medical Record:</span> #{{ orderData()!.order.medicalRecordId }}
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>

          <!-- Doctor & Order Financials -->
          <div class="col-md-6">
            <div class="card hms-card h-100">
              <div class="card-header border-0 pb-0">
                <h6 class="fw-bold mb-0 text-muted-2 text-uppercase small">
                  <i class="bi bi-hospital me-1 text-primary"></i> Clinical & Billing Details
                </h6>
              </div>
              <div class="card-body">
                <div class="mb-2">
                  <span class="text-muted-2 small">Prescribing Doctor:</span>
                  <div class="fw-bold fs-6">{{ formatDoctorName(orderData()!.order.doctorName) }}</div>
                </div>
                <hr class="my-2">
                <div class="d-flex justify-content-between align-items-center">
                  <span class="text-muted-2">Total Amount:</span>
                  <span class="fs-4 fw-bold text-primary">৳ {{ orderData()!.order.totalAmount | number:'1.2-2' }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Section: Order Tests & Items -->
        <div class="card hms-card mb-4">
          <div class="card-header border-0 pb-0 d-flex justify-content-between align-items-center">
            <h5 class="fw-bold mb-0">
              <i class="bi bi-clipboard2-pulse me-2 text-primary"></i>Ordered Tests
            </h5>
            <span class="badge badge-soft-primary">{{ orderData()!.items.length }} tests</span>
          </div>
          <div class="card-body p-0 mt-3">
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                  <tr>
                    <th style="width: 120px;">Test Code</th>
                    <th>Test Name</th>
                    <th class="text-end">Price</th>
                    <th class="text-center" style="width: 140px;">Status</th>
                    @if (canManageTechnician()) {
                      <th class="text-end" style="width: 120px;">Action</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (item of orderData()!.items; track item.labOrderItemId) {
                    <tr>
                      <td>
                        <span class="badge bg-light text-dark border font-monospace">{{ item.testCode }}</span>
                      </td>
                      <td class="fw-semibold">{{ item.testName }}</td>
                      <td class="text-end fw-semibold">৳ {{ item.price | number:'1.2-2' }}</td>
                      <td class="text-center">
                        <app-status-badge [status]="item.status" />
                      </td>
                      @if (canManageTechnician()) {
                        <td class="text-end">
                          @if (item.status !== 'Completed') {
                            <button
                              class="btn btn-sm btn-soft-primary"
                              (click)="openAddResultModal(item.labTestId)"
                            >
                              <i class="bi bi-plus-circle me-1"></i> Result
                            </button>
                          } @else {
                            <span class="text-success small fw-medium">
                              <i class="bi bi-check2"></i> Recorded
                            </span>
                          }
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Section: Results & Clinical Findings -->
        <div class="card hms-card mb-4">
          <div class="card-header border-0 pb-0 d-flex justify-content-between align-items-center">
            <h5 class="fw-bold mb-0">
              <i class="bi bi-journal-text me-2 text-primary"></i>Test Results & Laboratory Report
            </h5>
            <span class="badge badge-soft-info">{{ orderData()!.results.length }} results recorded</span>
          </div>

          <div class="card-body p-0 mt-3">
            @if (orderData()!.results.length === 0) {
              <div class="p-4 text-center text-muted-2">
                <i class="bi bi-inbox fs-2 mb-2 d-block"></i>
                No lab test results have been recorded for this order yet.
              </div>
            } @else {
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead class="table-light">
                    <tr>
                      <th>Test Name</th>
                      <th>Finding / Result</th>
                      <th>Reference Range</th>
                      <th>Recorded Date</th>
                      <th class="text-center">Flag</th>
                      <th class="text-center">Verification</th>
                      @if (canManageTechnician()) {
                        <th class="text-end" style="width: 110px;">Action</th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    @for (res of orderData()!.results; track res.labResultId) {
                      <tr [class.table-danger-subtle]="res.isAbnormal">
                        <td>
                          <div class="fw-semibold">{{ res.testName }}</div>
                          <span class="badge bg-light text-dark border font-monospace small">{{ res.testCode }}</span>
                          @if (res.resultNotes) {
                            <div class="small text-muted-2 mt-1">
                              <em>Note: {{ res.resultNotes }}</em>
                            </div>
                          }
                        </td>
                        <td>
                          <span class="fs-6 fw-bold" [class.text-danger]="res.isAbnormal">
                            {{ res.resultValue }}
                          </span>
                          @if (res.unit) {
                            <span class="text-muted-2 ms-1 small">{{ res.unit }}</span>
                          }
                        </td>
                        <td class="small">
                          @if (res.normalRangeMin !== null || res.normalRangeMax !== null) {
                            {{ res.normalRangeMin ?? 0 }} – {{ res.normalRangeMax ?? 0 }} {{ res.unit ?? '' }}
                          } @else {
                            <span class="text-muted-2">—</span>
                          }
                        </td>
                        <td class="small text-muted-2">
                          {{ res.resultDate | date:'medium' }}
                        </td>
                        <td class="text-center">
                          @if (res.isAbnormal) {
                            <span class="badge badge-soft-danger">
                              <i class="bi bi-exclamation-triangle-fill me-1"></i> Abnormal
                            </span>
                          } @else {
                            <span class="badge badge-soft-success">Normal</span>
                          }
                        </td>
                        <td class="text-center">
                          @if (isVerified(res.status)) {
                            <span class="badge badge-soft-success">
                              <i class="bi bi-shield-check me-1"></i> Verified
                            </span>
                          } @else {
                            <span class="badge badge-soft-warning">Pending Review</span>
                          }
                        </td>
                        @if (canManageTechnician()) {
                          <td class="text-end">
                            @if (!isVerified(res.status)) {
                              <button
                                class="btn btn-sm btn-soft-success"
                                title="Verify Result"
                                (click)="verifyResult(res.labResultId)"
                              >
                                <i class="bi bi-check2-circle me-1"></i> Verify
                              </button>
                            }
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

        <!-- Report Footer for Print -->
        <div class="row mt-5 pt-4 border-top text-center text-muted-2 small d-none d-print-block">
          <div class="col-4">
            <div class="border-top pt-2 mx-4">Prepared By (Lab Technician)</div>
          </div>
          <div class="col-4">
            <div class="border-top pt-2 mx-4">Verified By (Pathologist)</div>
          </div>
          <div class="col-4">
            <div class="border-top pt-2 mx-4">Authorized Signature</div>
          </div>
        </div>
      </div>
    }

    <!-- Result Entry Modal -->
    <app-modal
      [open]="showResultModal()"
      title="Record Lab Result"
      icon="bi-journal-plus"
      size="md"
      (closed)="closeResultModal()"
    >
      <form [formGroup]="resultForm" (ngSubmit)="saveResult()">
        <div class="row g-3">
          <div class="col-12">
            <label class="form-label fw-medium">Select Test <span class="text-danger">*</span></label>
            <select
              class="form-select"
              formControlName="labTestId"
              [class.is-invalid]="invalid(resultForm.controls.labTestId)"
            >
              <option [value]="null" disabled>Choose a test</option>
              @for (item of orderData()?.items ?? []; track item.labOrderItemId) {
                <option [value]="item.labTestId">
                  {{ item.testName }} ({{ item.testCode }}) - {{ item.status }}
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
              placeholder="e.g. 14.2 g/dL, Reactive, Negative"
              [class.is-invalid]="invalid(resultForm.controls.resultValue)"
            />
            <app-field-error [control]="resultForm.controls.resultValue" />
          </div>

          <div class="col-12">
            <label class="form-label fw-medium">Clinical Notes / Comments</label>
            <textarea
              class="form-control"
              rows="3"
              formControlName="resultNotes"
              placeholder="Remarks, microscopic findings or diagnostic notes..."
            ></textarea>
          </div>

          <div class="col-12">
            <div class="form-check form-switch mt-2">
              <input class="form-check-input" type="checkbox" id="abnormalSwitch" formControlName="isAbnormal" />
              <label class="form-check-label fw-medium text-danger" for="abnormalSwitch">
                <i class="bi bi-exclamation-triangle-fill me-1"></i> Flag as Abnormal / Out-of-Range
              </label>
            </div>
          </div>
        </div>
      </form>

      <div modal-footer>
        <button type="button" class="btn btn-light" (click)="closeResultModal()">Cancel</button>
        <button
          type="button"
          class="btn btn-gradient"
          (click)="saveResult()"
          [disabled]="savingResult()"
        >
          @if (savingResult()) {
            <span class="spinner-border spinner-border-sm me-1"></span> Saving...
          } @else {
            <i class="bi bi-check2 me-1"></i> Save Result
          }
        </button>
      </div>
    </app-modal>
  `,
  styles: [`
    .table-danger-subtle {
      background-color: rgba(220, 53, 69, 0.05) !important;
    }
    @media print {
      .btn, app-page-header .page-actions, .hms-modal-wrap, .hms-modal-backdrop {
        display: none !important;
      }
      body {
        background: #fff !important;
      }
      .card {
        box-shadow: none !important;
        border: 1px solid #ddd !important;
      }
    }
  `],
})
export class LabOrderDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private labService = inject(LabService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  readonly invalid = isInvalid;
  readonly orderId = signal<number>(0);
  readonly orderData = signal<LabOrderDetailResponse | null>(null);
  readonly loading = signal(true);
  readonly savingResult = signal(false);

  // Result Modal
  readonly showResultModal = signal(false);
  readonly resultForm = this.fb.group({
    labTestId: [null as number | null, [Validators.required]],
    resultValue: ['', [Validators.required, Validators.maxLength(100)]],
    resultNotes: ['', [Validators.maxLength(500)]],
    isAbnormal: [false],
  });

  // Roles
  readonly canManageTechnician = computed(() => this.auth.hasRole('Admin', 'LabTechnician'));
  readonly canMarkPaid = computed(() => this.auth.hasRole('Admin', 'Receptionist', 'Accountant', 'LabTechnician'));

  cleanName(name?: string | null): string {
    if (!name) return '';
    return name.replace(/\s*-\s*$/, '').trim();
  }

  formatDoctorName(name?: string | null): string {
    const cleaned = this.cleanName(name);
    if (!cleaned) return '';
    return /^(dr\.|prof\.|assoc\.|asst\.)/i.test(cleaned) ? cleaned : `Dr. ${cleaned}`;
  }

  readonly hasPendingItems = computed(() => {
    const data = this.orderData();
    if (!data) return false;
    return data.items.some((i) => i.status !== 'Completed');
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.orderId.set(Number(idParam));
      this.loadOrderDetail();
    } else {
      this.loading.set(false);
    }
  }

  loadOrderDetail(): void {
    this.loading.set(true);
    this.labService.getOrderById(this.orderId()).subscribe({
      next: (data) => {
        this.orderData.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.apiError(err, 'Failed to load order details');
      },
    });
  }

  isOrdered(): boolean {
    const s = String(this.orderData()?.order.status).toLowerCase();
    return s === 'ordered' || s === '0';
  }

  isSampleCollected(): boolean {
    const s = String(this.orderData()?.order.status).toLowerCase();
    return s === 'samplecollected' || s === '1';
  }

  isVerified(status: string | number): boolean {
    const s = String(status).toLowerCase();
    return s === 'verified' || s === '2';
  }

  updateStatus(newStatus: string): void {
    this.labService.updateOrderStatus(this.orderId(), newStatus).subscribe({
      next: () => {
        this.toast.success(`Order status updated to ${newStatus}`);
        this.loadOrderDetail();
      },
      error: (err) => {
        this.toast.apiError(err, 'Failed to update order status');
      },
    });
  }

  markPaid(): void {
    this.labService.markOrderPaid(this.orderId()).subscribe({
      next: () => {
        this.toast.success('Order marked as paid');
        this.loadOrderDetail();
      },
      error: (err) => {
        this.toast.apiError(err, 'Failed to mark order as paid');
      },
    });
  }

  openAddResultModal(preselectedTestId?: number): void {
    this.resultForm.reset({
      labTestId: preselectedTestId ?? (this.orderData()?.items[0]?.labTestId ?? null),
      resultValue: '',
      resultNotes: '',
      isAbnormal: false,
    });
    this.showResultModal.set(true);
  }

  closeResultModal(): void {
    this.showResultModal.set(false);
  }

  saveResult(): void {
    if (this.resultForm.invalid) {
      this.resultForm.markAllAsTouched();
      return;
    }

    const val = this.resultForm.getRawValue();
    const dto: CreateLabResultDto = {
      labOrderId: this.orderId(),
      labTestId: Number(val.labTestId),
      resultValue: val.resultValue!,
      resultNotes: val.resultNotes || undefined,
      isAbnormal: !!val.isAbnormal,
    };

    this.savingResult.set(true);
    this.labService.createResult(dto).subscribe({
      next: (res) => {
        this.savingResult.set(false);
        this.toast.success(res.message || 'Lab result recorded');
        this.closeResultModal();
        this.loadOrderDetail();
      },
      error: (err) => {
        this.savingResult.set(false);
        this.toast.apiError(err, 'Failed to record lab result');
      },
    });
  }

  verifyResult(resultId: number): void {
    this.labService.verifyResult(resultId).subscribe({
      next: () => {
        this.toast.success('Lab result verified successfully');
        this.loadOrderDetail();
      },
      error: (err) => {
        this.toast.apiError(err, 'Failed to verify result');
      },
    });
  }

  printReport(): void {
    window.print();
  }
}
