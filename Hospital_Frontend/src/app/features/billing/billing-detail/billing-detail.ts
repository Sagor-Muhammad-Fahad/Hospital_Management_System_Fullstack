import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ToastService } from '../../../core/services/toast.service';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { Bill, BillDetailsResponse, BillingService } from '../billing.service';

const PAYMENT_METHOD_LABELS: Record<number, string> = {
  0: 'Cash', 1: 'Card', 2: 'bKash', 3: 'Nagad', 4: 'Rocket', 5: 'Bank Transfer',
};

@Component({
  selector: 'app-billing-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, PageHeader, Loader, StatusBadge],
  template: `
    <app-page-header [title]="bill()?.billCode ?? 'Bill Detail'" icon="bi-receipt">
      <div class="d-flex gap-2 flex-wrap">
        <a routerLink="/billing" class="btn btn-outline-secondary btn-sm"><i class="bi bi-arrow-left me-1"></i>Back</a>
        @if (bill()) {
          <button class="btn btn-outline-dark btn-sm" (click)="printInvoice()">
            <i class="bi bi-printer me-1"></i> Print Invoice
          </button>
        }
      </div>
    </app-page-header>

    @if (loading()) {
      <app-loader [rows]="5" />
    } @else if (!bill()) {
      <div class="alert alert-warning">Bill not found.</div>
    } @else {
      <div class="row g-4">
        <!-- Bill Header -->
        <div class="col-lg-8">
          <div class="card hms-card mb-4">
            <div class="card-header border-0 d-flex justify-content-between align-items-center">
              <h5 class="fw-semibold mb-0"><i class="bi bi-receipt me-2 text-primary"></i>Invoice Details</h5>
              <app-status-badge [status]="bill()!.status" context="bill" />
            </div>
            <div class="card-body">
              <div class="row g-3 mb-4">
                <div class="col-sm-4"><label class="text-muted-2 small">Bill Code</label><div class="fw-bold font-monospace">{{ bill()!.billCode }}</div></div>
                <div class="col-sm-4"><label class="text-muted-2 small">Patient</label><div class="fw-medium">{{ cleanName(bill()!.patientName) }}</div></div>
                <div class="col-sm-4"><label class="text-muted-2 small">Bill Date</label><div class="fw-medium">{{ bill()!.billDate | date:'mediumDate' }}</div></div>
              </div>

              <!-- Line Items -->
              <h6 class="fw-semibold mb-3 text-muted">Bill Items</h6>
              @if (bill()!.items?.length) {
                <div class="table-responsive mb-3">
                  <table class="table hms-table mb-0">
                    <thead><tr><th>Description</th><th>Qty</th><th class="text-end">Unit Price</th><th class="text-end">Amount</th></tr></thead>
                    <tbody>
                      @for (item of bill()!.items; track item.billItemId) {
                        <tr>
                          <td>{{ item.itemDescription }}</td>
                          <td>{{ item.quantity }}</td>
                          <td class="text-end">৳{{ item.unitPrice | number:'1.2-2' }}</td>
                          <td class="text-end">৳{{ item.amount | number:'1.2-2' }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              } @else {
                <p class="text-muted-2 small">No line items.</p>
              }

              <!-- Totals -->
              <div class="row justify-content-end">
                <div class="col-sm-6">
                  <div class="table-responsive">
                    <table class="table table-sm mb-0">
                      <tbody>
                        <tr><td class="text-muted-2">Subtotal</td><td class="text-end fw-medium">৳{{ bill()!.subTotal | number:'1.2-2' }}</td></tr>
                        @if (bill()!.discountAmount > 0) {
                          <tr class="text-success"><td>Discount</td><td class="text-end">- ৳{{ bill()!.discountAmount | number:'1.2-2' }}</td></tr>
                        }
                        @if (bill()!.vatAmount > 0) {
                          <tr><td class="text-muted-2">VAT</td><td class="text-end">৳{{ bill()!.vatAmount | number:'1.2-2' }}</td></tr>
                        }
                        <tr class="border-top"><td class="fw-bold">Total</td><td class="text-end fw-bold fs-5 text-primary">৳{{ bill()!.totalAmount | number:'1.2-2' }}</td></tr>
                        <tr class="text-success"><td>Paid</td><td class="text-end">৳{{ bill()!.paidAmount | number:'1.2-2' }}</td></tr>
                        @if (bill()!.dueAmount > 0) {
                          <tr class="text-danger"><td class="fw-semibold">Due</td><td class="text-end fw-semibold">৳{{ bill()!.dueAmount | number:'1.2-2' }}</td></tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Payment History -->
        <div class="col-lg-4">
          <div class="card hms-card">
            <div class="card-header border-0">
              <h6 class="fw-semibold mb-0"><i class="bi bi-credit-card me-2 text-success"></i>Payment History</h6>
            </div>
            <div class="card-body p-0">
              @if (!bill()!.payments?.length) {
                <div class="text-center py-4 text-muted-2 small"><i class="bi bi-cash-coin me-1"></i>No payments yet.</div>
              } @else {
                <ul class="list-group list-group-flush">
                  @for (p of bill()!.payments; track p.paymentId) {
                    <li class="list-group-item px-3 py-3">
                      <div class="d-flex justify-content-between">
                        <div>
                          <div class="fw-medium small">৳{{ p.amount | number:'1.2-2' }}</div>
                          <div class="text-muted-2 small">{{ methodLabel(p.paymentMethod) }}</div>
                          @if (p.transactionReference) {
                            <code class="small text-muted-2">{{ p.transactionReference }}</code>
                          }
                        </div>
                        <div class="text-end">
                          <div class="small text-muted-2">{{ p.paymentDate | date:'shortDate' }}</div>
                          <app-status-badge [status]="p.status" context="payment" />
                        </div>
                      </div>
                    </li>
                  }
                </ul>
              }
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    @media print {
      .btn, app-page-header .page-actions {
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
export class BillingDetail implements OnInit {
  private svc = inject(BillingService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  bill = signal<Bill | null>(null);
  loading = signal(true);

  cleanName(name?: string | null): string {
    if (!name) return '';
    return name.replace(/\s*-\s*$/, '').trim();
  }

  methodLabel(v: string | number) {
    return PAYMENT_METHOD_LABELS[Number(v)] ?? String(v);
  }

  printInvoice(): void {
    window.print();
  }

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.svc.getBillById(id).subscribe({
      next: (resp: any) => {
        // getBillById returns BillDetailsResponse { bill, items, payments }
        if (resp && resp.bill) {
          this.bill.set(Object.assign({}, resp.bill, { items: resp.items, payments: resp.payments }));
        } else {
          this.bill.set(resp);
        }
        this.loading.set(false);
      },
      error: (e: any) => { this.toast.apiError(e); this.loading.set(false); },
    });
  }
}
