import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormArray, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { BillingService, Bill, BillingDashboard, PaymentMethodSummary, CreatePaymentDto, CreateBillDto, EligibleChargeItem, PatientEligibleChargesResponse, PAYMENT_METHODS, BILL_TYPES, BILL_ITEM_TYPES } from '../billing.service';
import { ApiService } from '../../../core/services/api.service';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { Pagination, PaginatePipe } from '../../../shared/components/pagination/pagination';
import { Loader } from '../../../shared/components/loader/loader';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { Modal } from '../../../shared/components/modal/modal';
import { StatCard } from '../../../shared/components/stat-card/stat-card';
import { BnNumberPipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-billing-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    DatePipe,
    DecimalPipe,
    PageHeader,
    Pagination,
    PaginatePipe,
    Loader,
    EmptyState,
    StatusBadge,
    Modal,
    StatCard,
    BnNumberPipe,
  ],
  template: `
    <app-page-header
      title="Billing & Invoices"
      subtitle="Manage patient bills, track payments and revenue"
      icon="bi-receipt"
    >
      <div class="d-flex gap-2">
        <button class="btn btn-soft-primary" (click)="toggleDashboardPanel()">
          <i class="bi bi-graph-up me-1"></i> {{ showDashboardPanel() ? 'Hide Analytics' : 'Revenue Analytics' }}
        </button>
        <button class="btn btn-gradient" (click)="openCreateBillModal()">
          <i class="bi bi-plus-lg me-1"></i> Create Bill
        </button>
      </div>
    </app-page-header>

    @if (showDashboardPanel() && dashboardData()) {
      <div class="card hms-card mb-4 border-primary border-opacity-25">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h6 class="fw-bold mb-0 text-primary">
              <i class="bi bi-bar-chart-line me-2"></i>Revenue & Payment Method Analytics
            </h6>
            <span class="badge bg-primary-subtle text-primary">Live Summary</span>
          </div>
          <div class="row g-3 mb-3">
            <div class="col-6 col-md-3">
              <div class="p-3 rounded-3 bg-light border">
                <div class="text-muted-2 small">Today's Revenue</div>
                <div class="fs-5 fw-bold text-success">৳ {{ dashboardData()!.todaysRevenue | number:'1.0-0' }}</div>
                <small class="text-muted-2">{{ dashboardData()!.todaysPaymentsReceived }} payments today</small>
              </div>
            </div>
            <div class="col-6 col-md-3">
              <div class="p-3 rounded-3 bg-light border">
                <div class="text-muted-2 small">This Month's Revenue</div>
                <div class="fs-5 fw-bold text-primary">৳ {{ dashboardData()!.thisMonthRevenue | number:'1.0-0' }}</div>
                <small class="text-muted-2">Current month collected</small>
              </div>
            </div>
            <div class="col-6 col-md-3">
              <div class="p-3 rounded-3 bg-light border">
                <div class="text-muted-2 small">This Year's Revenue</div>
                <div class="fs-5 fw-bold text-dark">৳ {{ dashboardData()!.thisYearRevenue | number:'1.0-0' }}</div>
                <small class="text-muted-2">YTD collected</small>
              </div>
            </div>
            <div class="col-6 col-md-3">
              <div class="p-3 rounded-3 bg-light border">
                <div class="text-muted-2 small">Pending Invoices</div>
                <div class="fs-5 fw-bold text-danger">{{ dashboardData()!.unpaidBillCount }} Unpaid / {{ dashboardData()!.partiallyPaidBillCount }} Partial</div>
                <small class="text-muted-2">Due: ৳ {{ dashboardData()!.totalOutstanding | number:'1.0-0' }}</small>
              </div>
            </div>
          </div>
          @if (paymentMethodSummary().length > 0) {
            <div class="d-flex flex-wrap gap-2 align-items-center pt-2 border-top">
              <span class="small fw-semibold text-muted-2 me-2">Collection by Method:</span>
              @for (pm of paymentMethodSummary(); track pm.paymentMethod) {
                <span class="badge bg-white text-dark border px-3 py-2">
                  <span class="fw-bold">{{ pm.paymentMethod }}:</span> ৳ {{ pm.totalAmount | number:'1.0-0' }}
                  <span class="text-muted-2 ms-1">({{ pm.transactionCount }})</span>
                </span>
              }
            </div>
          }
        </div>
      </div>
    }

    <!-- Summary KPI cards -->
    <div class="row g-3 mb-4">
      <div class="col-sm-6 col-xl-3">
        <app-stat-card
          label="Total Billed"
          [value]="'৳ ' + (totalBilled() | number:'1.0-0')"
          icon="bi-receipt-cutoff"
          color="primary"
          [hint]="bills().length + ' Total Bills'"
        />
      </div>
      <div class="col-sm-6 col-xl-3">
        <app-stat-card
          label="Total Collected"
          [value]="'৳ ' + (totalPaid() | number:'1.0-0')"
          icon="bi-cash-coin"
          color="success"
          hint="Received Revenue"
        />
      </div>
      <div class="col-sm-6 col-xl-3">
        <app-stat-card
          label="Total Outstanding"
          [value]="'৳ ' + (totalDue() | number:'1.0-0')"
          icon="bi-exclamation-circle"
          color="danger"
          [hint]="unpaidCount() + ' Unpaid / Partial'"
        />
      </div>
      <div class="col-sm-6 col-xl-3">
        <app-stat-card
          label="Paid Bills"
          [value]="paidCount() | bnNum"
          icon="bi-check2-circle"
          color="purple"
          hint="Fully settled"
        />
      </div>
    </div>

    <!-- Filter toolbar -->
    <div class="card hms-card mb-4">
      <div class="card-body p-3">
        <div class="row g-3 align-items-center">
          <div class="col-12 col-md-4 col-lg-3">
            <div class="input-group">
              <span class="input-group-text bg-transparent border-end-0 text-muted-2">
                <i class="bi bi-search"></i>
              </span>
              <input
                type="text"
                class="form-control border-start-0 ps-0"
                placeholder="Search bill code, patient, phone..."
                [(ngModel)]="searchTerm"
                (ngModelChange)="onFilterChange()"
              />
            </div>
          </div>
          <div class="col-6 col-md-3 col-lg-2">
            <select class="form-select" [(ngModel)]="selectedStatus" (ngModelChange)="onFilterChange()">
              <option value="">All Statuses</option>
              <option value="Unpaid">Unpaid</option>
              <option value="PartiallyPaid">Partially Paid</option>
              <option value="Paid">Paid</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <div class="col-6 col-md-3 col-lg-2">
            <input
              type="date"
              class="form-control"
              title="From date"
              [(ngModel)]="fromDate"
              (ngModelChange)="onDateRangeChange()"
            />
          </div>
          <div class="col-6 col-md-3 col-lg-2">
            <input
              type="date"
              class="form-control"
              title="To date"
              [(ngModel)]="toDate"
              (ngModelChange)="onDateRangeChange()"
            />
          </div>
          <div class="col-6 col-md-3 col-lg-3 d-flex gap-2 justify-content-end">
            <button class="btn btn-soft-secondary" (click)="resetFilters()" title="Reset Filters">
              <i class="bi bi-arrow-counterclockwise me-1"></i> Reset
            </button>
            <button class="btn btn-soft-primary" (click)="loadBills()" [disabled]="loading()">
              <i class="bi bi-arrow-repeat" [class.spin]="loading()"></i> Refresh
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Bills Table Card -->
    <div class="card hms-card">
      @if (loading()) {
        <app-loader />
      } @else if (filteredBills().length === 0) {
        <app-empty-state
          icon="bi-receipt"
          title="No Bills Found"
          text="No billing records match your search or filter criteria."
        >
          <button class="btn btn-gradient mt-2" (click)="openCreateBillModal()">
            <i class="bi bi-plus-lg me-1"></i> Create First Bill
          </button>
        </app-empty-state>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Bill Code</th>
                <th>Patient</th>
                <th>Bill Date</th>
                <th>Type</th>
                <th class="text-end">Total Amount</th>
                <th class="text-end">Paid</th>
                <th class="text-end">Due</th>
                <th class="text-center">Status</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (bill of filteredBills() | paginate: page() : pageSize; track bill.billId) {
                <tr>
                  <td>
                    <a [routerLink]="['/billing', bill.billId]" class="fw-semibold text-primary text-decoration-none font-monospace">
                      {{ bill.billCode }}
                    </a>
                  </td>
                  <td>
                    <div class="d-flex flex-column">
                      <span class="fw-medium">{{ cleanName(bill.patientName) || 'Patient #' + bill.patientId }}</span>
                      @if (bill.patientCode || bill.patientPhone) {
                        <small class="text-muted-2">
                          {{ bill.patientCode }} @if (bill.patientPhone) { • {{ bill.patientPhone }} }
                        </small>
                      }
                    </div>
                  </td>
                  <td>
                    <span class="text-nowrap">{{ bill.billDate | date:'mediumDate' }}</span>
                  </td>
                  <td>
                    <span class="badge bg-light text-dark border">{{ bill.billType }}</span>
                  </td>
                  <td class="text-end fw-semibold">
                    ৳ {{ bill.totalAmount | number:'1.2-2' }}
                  </td>
                  <td class="text-end text-success">
                    ৳ {{ bill.paidAmount | number:'1.2-2' }}
                  </td>
                  <td class="text-end" [class.text-danger]="bill.dueAmount > 0" [class.text-muted]="bill.dueAmount <= 0">
                    ৳ {{ bill.dueAmount | number:'1.2-2' }}
                  </td>
                  <td class="text-center">
                    <app-status-badge [status]="bill.status" />
                  </td>
                  <td class="text-end">
                    <div class="btn-group btn-group-sm">
                      <a [routerLink]="['/billing', bill.billId]" class="btn btn-soft-primary" title="View & Print Invoice">
                        <i class="bi bi-eye"></i>
                      </a>
                      @if (bill.dueAmount > 0 && bill.status !== 'Cancelled') {
                        <button class="btn btn-soft-success" (click)="openPaymentModal(bill)" title="Record Payment">
                          <i class="bi bi-cash-stack"></i> Pay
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
          [total]="filteredBills().length"
          [pageSize]="pageSize"
          [(page)]="page"
        />
      }
    </div>

    <!-- Payment Modal -->
    <app-modal
      [open]="showPaymentModal()"
      title="Record Payment"
      icon="bi-cash-coin"
      size="md"
      (closed)="showPaymentModal.set(false)"
    >
      @if (activeBill()) {
        <div class="mb-3 p-3 bg-light rounded-3 border">
          <div class="row g-2 small">
            <div class="col-6">
              <span class="text-muted-2">Bill Code:</span>
              <strong class="d-block font-monospace">{{ activeBill()!.billCode }}</strong>
            </div>
            <div class="col-6">
              <span class="text-muted-2">Patient:</span>
              <strong class="d-block">{{ activeBill()!.patientName || 'Patient #' + activeBill()!.patientId }}</strong>
            </div>
            <div class="col-4">
              <span class="text-muted-2">Total:</span>
              <div class="fw-semibold">৳ {{ activeBill()!.totalAmount | number:'1.2-2' }}</div>
            </div>
            <div class="col-4">
              <span class="text-muted-2">Paid:</span>
              <div class="text-success fw-semibold">৳ {{ activeBill()!.paidAmount | number:'1.2-2' }}</div>
            </div>
            <div class="col-4">
              <span class="text-muted-2">Due Amount:</span>
              <div class="text-danger fw-bold fs-6">৳ {{ activeBill()!.dueAmount | number:'1.2-2' }}</div>
            </div>
          </div>
        </div>

        <form [formGroup]="paymentForm" (ngSubmit)="submitPayment()">
          <div class="mb-3">
            <label class="form-label required">Payment Code</label>
            <input type="text" class="form-control font-monospace" formControlName="paymentCode" />
          </div>

          <div class="mb-3">
            <label class="form-label required">Payment Amount (৳)</label>
            <input
              type="number"
              class="form-control form-control-lg fw-bold"
              formControlName="amount"
              [max]="activeBill()!.dueAmount"
              min="1"
            />
            @if (paymentForm.get('amount')?.touched && paymentForm.get('amount')?.invalid) {
              <small class="text-danger">Amount must be greater than 0 and not exceed due amount (৳ {{ activeBill()!.dueAmount }}).</small>
            }
          </div>

          <div class="mb-3">
            <label class="form-label required">Payment Method</label>
            <select class="form-select" formControlName="paymentMethod">
              @for (method of paymentMethods; track method) {
                <option [value]="method">{{ method }}</option>
              }
            </select>
          </div>

          @if (isMfsMethod()) {
            <div class="mb-3">
              <label class="form-label required">MFS Account Number</label>
              <input type="text" class="form-control" placeholder="01XXXXXXXXX" formControlName="mfsAccountNumber" />
            </div>
          }

          @if (requiresTransactionRef()) {
            <div class="mb-3">
              <label class="form-label" [class.required]="isMfsMethod() || isCardMethod()">Transaction Reference / ID</label>
              <input type="text" class="form-control" placeholder="e.g. TRX12345678" formControlName="transactionReference" />
            </div>
          }

          <div class="mb-3">
            <label class="form-label">Notes (Optional)</label>
            <textarea class="form-control" rows="2" placeholder="Payment note..." formControlName="notes"></textarea>
          </div>
        </form>
      }

      <div modal-footer>
        <button type="button" class="btn btn-light" (click)="showPaymentModal.set(false)">Cancel</button>
        <button
          type="button"
          class="btn btn-gradient"
          (click)="submitPayment()"
          [disabled]="paymentSubmitting() || paymentForm.invalid"
        >
          @if (paymentSubmitting()) {
            <span class="spinner-border spinner-border-sm me-1"></span> Processing...
          } @else {
            <i class="bi bi-check2-circle me-1"></i> Confirm Payment
          }
        </button>
      </div>
    </app-modal>

    <!-- Create Bill Modal -->
    <app-modal
      [open]="showCreateModal()"
      title="Create New Bill"
      icon="bi-receipt"
      size="lg"
      (closed)="closeCreateBillModal()"
    >
      <form [formGroup]="billForm">
        <div class="row g-3 mb-3">
          <div class="col-md-4">
            <label class="form-label required">Bill Code</label>
            <input type="text" class="form-control font-monospace" formControlName="billCode" />
          </div>
          <div class="col-md-4">
            <label class="form-label required">Patient</label>
            <select class="form-select" formControlName="patientId" (change)="onPatientSelected()">
              <option [ngValue]="null" disabled>Select Patient...</option>
              @for (p of patients(); track p.patientId) {
                <option [ngValue]="p.patientId">{{ p.firstName }} {{ p.lastName }} ({{ p.patientCode }})</option>
              }
            </select>
          </div>
          <div class="col-md-4">
            <label class="form-label required">Bill Type</label>
            <select class="form-select" formControlName="billType" (change)="onBillTypeChanged()">
              @for (bt of billTypes; track bt) {
                <option [value]="bt">{{ bt }}</option>
              }
            </select>
          </div>
        </div>

        @if (eligibleChargesResponse(); as chargeSummary) {
          @if (chargeSummary.unpaidInvoiceCount > 0) {
            <div class="alert alert-warning py-2 px-3 mb-3 d-flex align-items-center justify-content-between small">
              <div>
                <i class="bi bi-exclamation-triangle-fill me-2"></i>
                <strong>Existing Unpaid Invoice(s):</strong>
                {{ chargeSummary.unpaidBillCodes.join(', ') }}
                (Due: <strong>৳ {{ chargeSummary.unpaidInvoiceDueAmount | number:'1.2-2' }}</strong>).
                Use the <strong>Pay</strong> action in the bills list to settle existing invoices.
              </div>
            </div>
          }

          @if (chargeSummary.hasAppointmentCharges || chargeSummary.hasLabCharges) {
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2 mb-3 rounded-3 bg-primary-subtle border border-primary border-opacity-25 small">
              <div class="d-flex flex-wrap align-items-center gap-3">
                <span class="fw-semibold text-primary">
                  <i class="bi bi-lightning-charge-fill me-1"></i>Eligible Unbilled Charges:
                </span>
                <span class="badge" [class.bg-primary]="chargeSummary.hasAppointmentCharges" [class.bg-secondary]="!chargeSummary.hasAppointmentCharges">
                  Appointments: {{ chargeSummary.appointmentChargeCount }} (৳ {{ chargeSummary.appointmentSubTotal | number:'1.2-2' }})
                </span>
                <span class="badge" [class.bg-info]="chargeSummary.hasLabCharges" [class.text-dark]="chargeSummary.hasLabCharges" [class.bg-secondary]="!chargeSummary.hasLabCharges">
                  Lab Tests: {{ chargeSummary.labChargeCount }} (৳ {{ chargeSummary.labSubTotal | number:'1.2-2' }})
                </span>
              </div>
              @if (hasFilteredOutEligibleCharges()) {
                <button type="button" class="btn btn-xs btn-primary py-0 px-2" (click)="includeAllEligibleCharges()">
                  <i class="bi bi-layers me-1"></i>Include All (Combined)
                </button>
              }
            </div>
          }
        }

        <div class="mb-3">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h6 class="mb-0 fw-semibold">Bill Items</h6>
            <button type="button" class="btn btn-sm btn-soft-primary" (click)="addItemRow()">
              <i class="bi bi-plus-lg me-1"></i> Add Item
            </button>
          </div>

          @if (chargesLoading()) {
            <div class="border rounded-3 p-4 text-center bg-light">
              <div class="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
              <span class="text-muted fw-medium">Loading eligible appointment and lab charges for selected patient...</span>
            </div>
          } @else if (chargesError()) {
            <div class="alert alert-danger d-flex align-items-center justify-content-between py-2 px-3 mb-2">
              <div>
                <i class="bi bi-exclamation-octagon-fill me-2"></i>
                <span>{{ chargesError() }}</span>
              </div>
              <button type="button" class="btn btn-sm btn-outline-danger" (click)="retryLoadCharges()">
                <i class="bi bi-arrow-clockwise me-1"></i> Retry
              </button>
            </div>
          } @else if (!billForm.get('patientId')?.value && itemsArray.length === 0) {
            <div class="border rounded-3 p-4 text-center bg-light text-muted small">
              <i class="bi bi-person-check fs-4 d-block mb-1 text-primary"></i>
              Select a patient above to automatically populate their eligible, unbilled appointment and lab test charges.
            </div>
          } @else if (billForm.get('patientId')?.value && itemsArray.length === 0) {
            <div class="border rounded-3 p-4 text-center bg-light text-muted small">
              <i class="bi bi-inbox fs-4 d-block mb-1 text-secondary"></i>
              No eligible unbilled charges found for the selected criteria. You can click <strong>+ Add Item</strong> to add a manual charge.
            </div>
          }

          @if (!chargesLoading() && itemsArray.length > 0) {
            <div class="table-responsive border rounded-3">
              <table class="table table-sm align-middle mb-0">
                <thead class="table-light">
                  <tr>
                    <th style="width: 42%">Description</th>
                    <th style="width: 22%">Item Type</th>
                    <th style="width: 12%">Qty</th>
                    <th style="width: 16%">Unit Price</th>
                    <th style="width: 8%"></th>
                  </tr>
                </thead>
                <tbody formArrayName="items">
                  @for (item of itemsArray.controls; track $index) {
                    <tr [formGroupName]="$index">
                      <td>
                        <input
                          type="text"
                          class="form-control form-control-sm"
                          placeholder="Description"
                          formControlName="itemDescription"
                        />
                        @if (item.get('sourceCode')?.value) {
                          <div class="text-muted mt-1" style="font-size: 0.72rem;">
                            <i class="bi bi-link-45deg"></i> Linked Source:
                            <span class="font-monospace fw-semibold">{{ item.get('sourceCode')?.value }}</span>
                          </div>
                        }
                      </td>
                      <td>
                        <select
                          class="form-select form-select-sm"
                          formControlName="itemType"
                        >
                          @for (it of (item.get('referenceId')?.value ? [item.get('itemType')?.value] : billItemTypes); track it) {
                            <option [value]="it">{{ it }}</option>
                          }
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          class="form-control form-control-sm text-end"
                          min="1"
                          formControlName="quantity"
                          [readonly]="!!item.get('referenceId')?.value"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          class="form-control form-control-sm text-end"
                          min="0"
                          step="0.01"
                          formControlName="unitPrice"
                          [readonly]="!!item.get('referenceId')?.value"
                        />
                      </td>
                      <td class="text-center">
                        <button
                          type="button"
                          class="btn btn-icon btn-sm btn-soft-danger"
                          (click)="removeItemRow($index)"
                          title="Remove item"
                        >
                          <i class="bi bi-trash"></i>
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <div class="row g-3">
          <div class="col-md-4">
            <label class="form-label">Discount Amount (৳)</label>
            <input type="number" class="form-control text-end" min="0" formControlName="discountAmount" />
          </div>
          <div class="col-md-4">
            <label class="form-label">Discount Reason</label>
            <input type="text" class="form-control" placeholder="e.g. Senior citizen, Special" formControlName="discountReason" />
          </div>
          <div class="col-md-4">
            <label class="form-label">VAT / Tax Amount (৳)</label>
            <input type="number" class="form-control text-end" min="0" formControlName="vatAmount" />
          </div>
        </div>

        <!-- Calculated Summary -->
        <div class="mt-4 p-3 bg-light rounded-3 border">
          <div class="d-flex justify-content-between mb-1">
            <span class="text-muted-2">Subtotal:</span>
            <span class="fw-semibold">৳ {{ calculatedSubtotal() | number:'1.2-2' }}</span>
          </div>
          <div class="d-flex justify-content-between mb-1 text-danger">
            <span>Discount:</span>
            <span>- ৳ {{ (billForm.get('discountAmount')?.value || 0) | number:'1.2-2' }}</span>
          </div>
          <div class="d-flex justify-content-between mb-2 text-muted-2">
            <span>VAT:</span>
            <span>+ ৳ {{ (billForm.get('vatAmount')?.value || 0) | number:'1.2-2' }}</span>
          </div>
          <hr class="my-2" />
          <div class="d-flex justify-content-between fs-5 fw-bold text-primary">
            <span>Total Amount:</span>
            <span>৳ {{ calculatedTotal() | number:'1.2-2' }}</span>
          </div>
        </div>
      </form>

      <div modal-footer>
        <button type="button" class="btn btn-light" (click)="closeCreateBillModal()">Cancel</button>
        <button
          type="button"
          class="btn btn-gradient"
          (click)="submitCreateBill()"
          [disabled]="billSubmitting() || chargesLoading() || billForm.invalid || itemsArray.length === 0"
        >
          @if (billSubmitting()) {
            <span class="spinner-border spinner-border-sm me-1"></span> Creating...
          } @else {
            <i class="bi bi-check-lg me-1"></i> Create Bill
          }
        </button>
      </div>
    </app-modal>
  `,
  styles: [`
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { 100% { transform: rotate(360deg); } }
  `]
})
export class BillingList implements OnInit {
  private billingService = inject(BillingService);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  readonly paymentMethods = PAYMENT_METHODS;
  readonly billTypes = BILL_TYPES;
  readonly billItemTypes = BILL_ITEM_TYPES;

  readonly bills = signal<Bill[]>([]);
  readonly patients = signal<{ patientId: number; patientCode: string; firstName: string; lastName: string }[]>([]);
  readonly showDashboardPanel = signal(false);
  readonly dashboardData = signal<BillingDashboard | null>(null);
  readonly paymentMethodSummary = signal<PaymentMethodSummary[]>([]);
  readonly loading = signal(true);
  readonly page = signal(1);
  readonly pageSize = 10;

  // Filters
  searchTerm = '';
  selectedStatus = '';
  fromDate = '';
  toDate = '';

  // Payment Modal
  readonly showPaymentModal = signal(false);
  readonly activeBill = signal<Bill | null>(null);
  readonly paymentSubmitting = signal(false);

  // Create Bill Modal
  readonly showCreateModal = signal(false);
  readonly billSubmitting = signal(false);
  readonly chargesLoading = signal(false);
  readonly chargesError = signal<string | null>(null);
  readonly eligibleChargesResponse = signal<PatientEligibleChargesResponse | null>(null);
  private chargeRequestSeq = 0;

  paymentForm!: FormGroup;
  billForm!: FormGroup;

  // Aggregated KPIs
  readonly totalBilled = computed(() => this.bills().reduce((acc, b) => acc + (b.totalAmount || 0), 0));
  readonly totalPaid = computed(() => this.bills().reduce((acc, b) => acc + (b.paidAmount || 0), 0));
  readonly totalDue = computed(() => this.bills().reduce((acc, b) => acc + (b.dueAmount || 0), 0));
  readonly unpaidCount = computed(() => this.bills().filter(b => b.status === 'Unpaid' || b.status === 'PartiallyPaid' || b.status === 0 || b.status === 1).length);
  readonly paidCount = computed(() => this.bills().filter(b => b.status === 'Paid' || b.status === 2).length);

  readonly filteredBills = computed(() => {
    let list = this.bills();
    const term = this.searchTerm.trim().toLowerCase();
    const status = this.selectedStatus;

    if (term) {
      list = list.filter(b =>
        (b.billCode && b.billCode.toLowerCase().includes(term)) ||
        (b.patientName && b.patientName.toLowerCase().includes(term)) ||
        (b.patientPhone && b.patientPhone.includes(term)) ||
        (b.patientCode && b.patientCode.toLowerCase().includes(term))
      );
    }

    if (status) {
      list = list.filter(b => {
        const s = String(b.status).toLowerCase();
        return s === status.toLowerCase();
      });
    }

    return list;
  });

  ngOnInit(): void {
    this.initForms();
    this.loadBills();
    this.loadPatientsAndAnalytics();
  }

  toggleDashboardPanel(): void {
    this.showDashboardPanel.update(v => !v);
    if (this.showDashboardPanel()) {
      this.loadAnalytics();
    }
  }

  private loadPatientsAndAnalytics(): void {
    this.api.get<{ patientId: number; patientCode: string; firstName: string; lastName: string }[]>('patient').subscribe({
      next: (pts) => this.patients.set(pts ?? []),
      error: () => {}
    });
    this.loadAnalytics();
  }

  private loadAnalytics(): void {
    this.billingService.getDashboard().subscribe({
      next: (d) => this.dashboardData.set(d),
      error: () => {}
    });
    this.billingService.getPaymentMethodSummary().subscribe({
      next: (pm) => this.paymentMethodSummary.set(pm ?? []),
      error: () => {}
    });
  }

  private initForms(): void {
    this.paymentForm = this.fb.group({
      paymentCode: ['', Validators.required],
      amount: [0, [Validators.required, Validators.min(1)]],
      paymentMethod: ['Cash', Validators.required],
      transactionReference: [''],
      mfsAccountNumber: [''],
      notes: ['']
    });

    this.billForm = this.fb.group({
      billCode: ['', Validators.required],
      patientId: [null, [Validators.required, Validators.min(1)]],
      billType: ['Appointment', Validators.required],
      discountAmount: [0, Validators.min(0)],
      discountReason: [''],
      vatAmount: [0, Validators.min(0)],
      items: this.fb.array([])
    });
  }

  get itemsArray(): FormArray {
    return this.billForm.get('items') as FormArray;
  }

  addItemRow(
    itemDescription = '',
    itemType = 'Consultation',
    quantity = 1,
    unitPrice = 0,
    referenceId: number | null = null,
    sourceCode = ''
  ): void {
    this.itemsArray.push(
      this.fb.group({
        itemDescription: [itemDescription, Validators.required],
        itemType: [itemType, Validators.required],
        referenceId: [referenceId],
        sourceCode: [sourceCode],
        quantity: [quantity, [Validators.required, Validators.min(1)]],
        unitPrice: [unitPrice, [Validators.required, Validators.min(0)]]
      })
    );
  }

  removeItemRow(index: number): void {
    if (index >= 0 && index < this.itemsArray.length) {
      this.itemsArray.removeAt(index);
    }
  }

  calculatedSubtotal(): number {
    let sum = 0;
    for (const ctrl of this.itemsArray.controls) {
      const q = ctrl.get('quantity')?.value || 0;
      const p = ctrl.get('unitPrice')?.value || 0;
      sum += q * p;
    }
    return sum;
  }

  calculatedTotal(): number {
    const sub = this.calculatedSubtotal();
    const discount = this.billForm?.get('discountAmount')?.value || 0;
    const vat = this.billForm?.get('vatAmount')?.value || 0;
    return Math.max(0, sub - discount + vat);
  }

  loadBills(): void {
    this.loading.set(true);
    this.billingService.getAllBills().subscribe({
      next: (data) => { this.bills.set(data ?? []); this.loading.set(false); },
      error: (err) => { this.toast.apiError(err); this.loading.set(false); }
    });
  }

  onFilterChange(): void {
    this.page.set(1);
  }

  cleanName(name?: string | null): string {
    if (!name) return '';
    return name.replace(/\s*-\s*$/, '').trim();
  }

  onDateRangeChange(): void {
    if (this.fromDate && this.toDate) {
      this.loading.set(true);
      this.billingService.getBillsByDateRange(this.fromDate, this.toDate).subscribe({
        next: (data) => { this.bills.set(data ?? []); this.loading.set(false); this.page.set(1); },
        error: (err) => { this.toast.apiError(err); this.loading.set(false); }
      });
    } else {
      this.loadBills();
    }
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedStatus = '';
    this.fromDate = '';
    this.toDate = '';
    this.loadBills();
    this.page.set(1);
  }

  openPaymentModal(bill: Bill): void {
    this.activeBill.set(bill);
    const code = 'PAY-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    this.paymentForm.reset({
      paymentCode: code,
      amount: bill.dueAmount,
      paymentMethod: 'Cash',
      transactionReference: '',
      mfsAccountNumber: '',
      notes: ''
    });
    this.showPaymentModal.set(true);
  }

  isMfsMethod(): boolean {
    const m = this.paymentForm?.get('paymentMethod')?.value;
    return m === 'bKash' || m === 'Nagad' || m === 'Rocket';
  }

  isCardMethod(): boolean {
    const m = this.paymentForm?.get('paymentMethod')?.value;
    return m === 'Card' || m === 'BankTransfer';
  }

  requiresTransactionRef(): boolean {
    return this.isMfsMethod() || this.isCardMethod();
  }

  submitPayment(): void {
    if (this.paymentForm.invalid || !this.activeBill()) return;
    const formVal = this.paymentForm.value;
    const bill = this.activeBill()!;

    if (formVal.amount > bill.dueAmount) {
      this.toast.error(`Payment amount cannot exceed due amount (৳ ${bill.dueAmount})`);
      return;
    }

    const methodIndex = PAYMENT_METHODS.indexOf(formVal.paymentMethod);
    const dto: CreatePaymentDto = {
      paymentCode: formVal.paymentCode,
      billId: bill.billId,
      amount: Number(formVal.amount),
      paymentMethod: methodIndex >= 0 ? methodIndex : 0,
      transactionReference: formVal.transactionReference || null,
      mfsAccountNumber: formVal.mfsAccountNumber || null,
      notes: formVal.notes || null
    };

    this.paymentSubmitting.set(true);
    this.billingService.createPayment(dto).subscribe({
      next: (res) => {
        this.toast.success(res.message || 'Payment recorded successfully!');
        this.paymentSubmitting.set(false);
        this.showPaymentModal.set(false);
        this.loadBills();
        this.loadAnalytics();
      },
      error: (err) => {
        this.paymentSubmitting.set(false);
        this.toast.apiError(err);
      }
    });
  }

  openCreateBillModal(): void {
    this.chargeRequestSeq++;
    this.chargesLoading.set(false);
    this.chargesError.set(null);
    this.eligibleChargesResponse.set(null);

    const code = 'BILL-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    this.billForm.reset({
      billCode: code,
      patientId: null,
      billType: 'Appointment',
      discountAmount: 0,
      discountReason: '',
      vatAmount: 0
    });
    this.itemsArray.clear();
    this.showCreateModal.set(true);
  }

  closeCreateBillModal(): void {
    this.chargeRequestSeq++;
    this.chargesLoading.set(false);
    this.showCreateModal.set(false);
  }

  onPatientSelected(): void {
    const rawPatientId = this.billForm.get('patientId')?.value;
    const patientId = Number(rawPatientId);

    // Clear items from the previous patient immediately
    this.itemsArray.clear();
    this.chargesError.set(null);
    this.eligibleChargesResponse.set(null);

    if (!patientId || patientId <= 0) {
      this.chargeRequestSeq++;
      this.chargesLoading.set(false);
      return;
    }

    this.loadEligibleChargesForPatient(patientId);
  }

  retryLoadCharges(): void {
    const patientId = Number(this.billForm.get('patientId')?.value);
    if (patientId > 0) {
      this.loadEligibleChargesForPatient(patientId);
    }
  }

  private loadEligibleChargesForPatient(patientId: number): void {
    const reqId = ++this.chargeRequestSeq;
    this.chargesLoading.set(true);
    this.chargesError.set(null);
    this.itemsArray.clear();

    this.billingService.getEligibleCharges(patientId).subscribe({
      next: (res) => {
        // Ignore late response if user switched patients or closed modal
        if (reqId !== this.chargeRequestSeq) return;

        this.chargesLoading.set(false);
        this.eligibleChargesResponse.set(res);

        if (res.items && res.items.length > 0) {
          this.billForm.patchValue({ billType: res.recommendedBillType }, { emitEvent: false });
          this.populateEligibleItemsForBillType(res.recommendedBillType, res.items, false);
        }
      },
      error: (err) => {
        if (reqId !== this.chargeRequestSeq) return;
        this.chargesLoading.set(false);
        const msg = err?.error?.message || err?.error?.Message || 'Failed to load eligible charges for the selected patient.';
        this.chargesError.set(msg);
      }
    });
  }

  onBillTypeChanged(): void {
    const summary = this.eligibleChargesResponse();
    if (!summary) return;
    const selectedType = String(this.billForm.get('billType')?.value || 'Appointment');
    this.populateEligibleItemsForBillType(selectedType, summary.items, true);
  }

  hasFilteredOutEligibleCharges(): boolean {
    const summary = this.eligibleChargesResponse();
    if (!summary || !summary.items.length) return false;
    const selectedType = String(this.billForm.get('billType')?.value || '');
    if (selectedType === 'Appointment' && summary.hasLabCharges) return true;
    if (selectedType === 'LabTest' && summary.hasAppointmentCharges) return true;
    return false;
  }

  includeAllEligibleCharges(): void {
    const summary = this.eligibleChargesResponse();
    if (!summary) return;
    this.billForm.patchValue({ billType: 'Combined' }, { emitEvent: false });
    this.populateEligibleItemsForBillType('Combined', summary.items, true);
  }

  private populateEligibleItemsForBillType(
    billType: string,
    eligibleItems: EligibleChargeItem[],
    preserveManualRows: boolean
  ): void {
    const manualRows: { itemDescription: string; itemType: string; quantity: number; unitPrice: number }[] = [];
    if (preserveManualRows) {
      for (const ctrl of this.itemsArray.controls) {
        if (!ctrl.get('referenceId')?.value) {
          manualRows.push({
            itemDescription: ctrl.get('itemDescription')?.value || '',
            itemType: ctrl.get('itemType')?.value || 'Other',
            quantity: Number(ctrl.get('quantity')?.value || 1),
            unitPrice: Number(ctrl.get('unitPrice')?.value || 0)
          });
        }
      }
    }

    this.itemsArray.clear();

    let filtered = eligibleItems;
    if (billType === 'Appointment') {
      filtered = eligibleItems.filter(i => i.itemType === 'Consultation');
    } else if (billType === 'LabTest') {
      filtered = eligibleItems.filter(i => i.itemType === 'LabTest');
    }

    for (const item of filtered) {
      this.addItemRow(
        item.itemDescription,
        item.itemType,
        item.quantity,
        item.unitPrice,
        item.referenceId,
        item.sourceCode
      );
    }

    for (const m of manualRows) {
      this.addItemRow(m.itemDescription, m.itemType, m.quantity, m.unitPrice, null, '');
    }
  }

  submitCreateBill(): void {
    if (this.billForm.invalid || this.itemsArray.length === 0) {
      this.billForm.markAllAsTouched();
      return;
    }

    const val = this.billForm.getRawValue();
    const typeIndex = BILL_TYPES.indexOf(val.billType);

    const dto: CreateBillDto = {
      billCode: val.billCode,
      patientId: Number(val.patientId),
      billType: typeIndex >= 0 ? typeIndex : 0,
      discountAmount: Number(val.discountAmount || 0),
      discountReason: val.discountReason || undefined,
      vatAmount: Number(val.vatAmount || 0),
      items: val.items.map((i: { itemDescription: string; itemType: string; referenceId?: number | null; quantity: number; unitPrice: number }) => {
        const itIndex = BILL_ITEM_TYPES.indexOf(i.itemType as typeof BILL_ITEM_TYPES[number]);
        return {
          itemDescription: i.itemDescription,
          itemType: itIndex >= 0 ? itIndex : 0,
          referenceId: i.referenceId ?? null,
          quantity: Number(i.quantity),
          unitPrice: Number(i.unitPrice)
        };
      })
    };

    this.billSubmitting.set(true);
    this.billingService.createBill(dto).subscribe({
      next: (res) => {
        this.toast.success(res.message || 'Bill created successfully!');
        this.billSubmitting.set(false);
        this.closeCreateBillModal();
        this.loadBills();
        this.loadAnalytics();
      },
      error: (err) => {
        this.billSubmitting.set(false);
        this.toast.apiError(err);

        const code = err?.error?.code || err?.error?.Code;
        if (err?.status === 409 || code === 'CHARGE_UNAVAILABLE') {
          const patientId = Number(val.patientId);
          if (patientId > 0) {
            this.loadEligibleChargesForPatient(patientId);
          }
        }
      }
    });
  }
}
