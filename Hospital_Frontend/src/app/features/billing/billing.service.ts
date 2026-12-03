import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService, QueryParams } from '../../core/services/api.service';

export type BillTypeStr = 'Appointment' | 'LabTest' | 'Pharmacy' | 'Admission' | 'Combined';
export type BillStatusStr = 'Unpaid' | 'PartiallyPaid' | 'Paid' | 'Cancelled';
export type BillItemTypeStr = 'Consultation' | 'LabTest' | 'Medicine' | 'BedCharge' | 'Procedure' | 'Other';
export type PaymentMethodStr = 'Cash' | 'Card' | 'bKash' | 'Nagad' | 'Rocket' | 'BankTransfer';
export type PaymentStatusStr = 'Success' | 'Pending' | 'Failed' | 'Refunded';

export interface BillItem {
  billItemId?: number;
  billId?: number;
  itemDescription: string;
  itemType: string | number;
  referenceId?: number;
  quantity: number;
  unitPrice: number;
  amount?: number;
}

export interface Payment {
  paymentId: number;
  paymentCode: string;
  billId: number;
  paymentDate: string;
  amount: number;
  paymentMethod: string | number;
  transactionReference?: string;
  mfsAccountNumber?: string;
  receivedByUserId?: number;
  receivedBy?: string;
  status: string | number;
  notes?: string;
}

export interface Bill {
  billId: number;
  billCode: string;
  patientId: number;
  patientCode?: string;
  patientName?: string;
  patientPhone?: string;
  billDate: string;
  billType: string | number;
  subTotal: number;
  discountAmount: number;
  discountReason?: string;
  vatAmount: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  status: string | number;
  createdByUserId?: number;
  createdByUser?: string;
  createdAt: string;
  items?: BillItem[];
  payments?: Payment[];
}

export interface BillDetailsResponse {
  bill: Bill;
  items: BillItem[];
  payments: Payment[];
}

export interface BillingDashboard {
  todaysRevenue: number;
  thisMonthRevenue: number;
  thisYearRevenue: number;
  totalOutstanding: number;
  unpaidBillCount: number;
  partiallyPaidBillCount: number;
  todaysBillsCreated: number;
  todaysPaymentsReceived: number;
  todaysDiscountGiven?: number;
}

export interface DailyRevenue {
  date: string;
  totalBilled: number;
  totalCollected: number;
}

export interface MonthlyRevenue {
  month: number;
  monthName?: string;
  totalBilled: number;
  totalCollected: number;
}

export interface PaymentMethodSummary {
  paymentMethod: string;
  totalAmount: number;
  transactionCount: number;
}

export interface BillTypeSummary {
  billType: string;
  totalAmount: number;
  billCount: number;
}

export interface PatientBillingSummary {
  patientId: number;
  totalBilled: number;
  totalPaid: number;
  totalDue: number;
  billCount: number;
  bills?: Bill[];
}

export interface CreateBillItemDto {
  itemDescription: string;
  itemType: number | string;
  referenceId?: number | null;
  quantity: number;
  unitPrice: number;
}

export interface EligibleChargeItem {
  sourceType: 'Appointment' | 'LabOrderItem' | string;
  itemType: 'Consultation' | 'LabTest' | string;
  referenceId: number;
  labOrderId?: number | null;
  sourceCode: string;
  itemDescription: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  serviceDate: string;
  status: string;
}

export interface PatientEligibleChargesResponse {
  patientId: number;
  patientCode: string;
  patientName: string;
  hasAppointmentCharges: boolean;
  hasLabCharges: boolean;
  appointmentChargeCount: number;
  labChargeCount: number;
  appointmentSubTotal: number;
  labSubTotal: number;
  subTotal: number;
  recommendedBillType: BillTypeStr;
  unpaidInvoiceCount: number;
  unpaidInvoiceDueAmount: number;
  unpaidBillCodes: string[];
  items: EligibleChargeItem[];
}

export interface CreateBillDto {
  billCode: string;
  patientId: number;
  billType: number | string;
  discountAmount: number;
  discountReason?: string;
  vatAmount: number;
  items: CreateBillItemDto[];
}

export interface UpdateBillDto {
  discountAmount: number;
  discountReason?: string;
  vatAmount: number;
}

export interface CreatePaymentDto {
  paymentCode: string;
  billId: number;
  amount: number;
  paymentMethod: number | string;
  transactionReference?: string;
  mfsAccountNumber?: string;
  notes?: string;
}

export const BILL_TYPES = ['Appointment', 'LabTest', 'Pharmacy', 'Admission', 'Combined'] as const;
export const BILL_STATUSES = ['Unpaid', 'PartiallyPaid', 'Paid', 'Cancelled'] as const;
export const BILL_ITEM_TYPES = ['Consultation', 'LabTest', 'Medicine', 'BedCharge', 'Procedure', 'Other'] as const;
export const PAYMENT_METHODS = ['Cash', 'Card', 'bKash', 'Nagad', 'Rocket', 'BankTransfer'] as const;
export const PAYMENT_STATUSES = ['Success', 'Pending', 'Failed', 'Refunded'] as const;

@Injectable({ providedIn: 'root' })
export class BillingService {
  private api = inject(ApiService);

  // ── Dashboard & Reports ─────────────────────────────────────────
  getDashboard(): Observable<BillingDashboard> {
    return this.api.get<BillingDashboard>('billing/dashboard');
  }

  getDailyRevenue(from: string, to: string): Observable<DailyRevenue[]> {
    return this.api.get<DailyRevenue[]>('billing/revenue/daily', { from, to });
  }

  getMonthlyRevenue(year?: number): Observable<MonthlyRevenue[]> {
    return this.api.get<MonthlyRevenue[]>('billing/revenue/monthly', { year });
  }

  getPaymentMethodSummary(from?: string, to?: string): Observable<PaymentMethodSummary[]> {
    return this.api.get<PaymentMethodSummary[]>('billing/summary/payment-methods', { from, to });
  }

  getBillTypeSummary(from?: string, to?: string): Observable<BillTypeSummary[]> {
    return this.api.get<BillTypeSummary[]>('billing/summary/bill-types', { from, to });
  }

  getPatientBillingSummary(patientId: number): Observable<PatientBillingSummary> {
    return this.api.get<PatientBillingSummary>(`billing/summary/patient/${patientId}`);
  }

  // ── Bills ───────────────────────────────────────────────────────
  getAllBills(): Observable<Bill[]> {
    return this.api.get<Bill[]>('billing/bills');
  }

  getEligibleCharges(patientId: number): Observable<PatientEligibleChargesResponse> {
    return this.api.get<PatientEligibleChargesResponse>(`billing/patients/${patientId}/eligible-charges`);
  }

  getBillById(id: number): Observable<BillDetailsResponse> {
    return this.api.get<BillDetailsResponse>(`billing/bills/${id}`);
  }

  getBillDetails(id: number): Observable<Bill> {
    return this.api.get<Bill>(`billing/bills/details/${id}`);
  }

  getBillsByPatient(patientId: number): Observable<Bill[]> {
    return this.api.get<Bill[]>(`billing/bills/patient/${patientId}`);
  }

  getUnpaidBills(): Observable<Bill[]> {
    return this.api.get<Bill[]>('billing/bills/unpaid');
  }

  getBillsByStatus(status: string | number): Observable<Bill[]> {
    return this.api.get<Bill[]>(`billing/bills/status/${status}`);
  }

  getBillsByDateRange(from: string, to: string): Observable<Bill[]> {
    return this.api.get<Bill[]>('billing/bills/daterange', { from, to });
  }

  createBill(dto: CreateBillDto): Observable<{ billId: number; billCode: string; totalAmount: number; message: string }> {
    return this.api.post<{ billId: number; billCode: string; totalAmount: number; message: string }>('billing/bills', dto);
  }

  updateBill(id: number, dto: UpdateBillDto): Observable<{ message: string }> {
    return this.api.put<{ message: string }>(`billing/bills/${id}`, dto);
  }

  // ── Payments ────────────────────────────────────────────────────
  getPaymentsByBill(billId: number): Observable<Payment[]> {
    return this.api.get<Payment[]>(`billing/payments/bill/${billId}`);
  }

  getPaymentById(id: number): Observable<Payment> {
    return this.api.get<Payment>(`billing/payments/${id}`);
  }

  getPaymentsByDateRange(from: string, to: string): Observable<Payment[]> {
    return this.api.get<Payment[]>('billing/payments/daterange', { from, to });
  }

  getPaymentsByMethod(method: string | number): Observable<Payment[]> {
    return this.api.get<Payment[]>(`billing/payments/method/${method}`);
  }

  createPayment(dto: CreatePaymentDto): Observable<{
    paymentId: number;
    paymentCode: string;
    amount: number;
    billDueAmount: number;
    billStatus: string;
    message: string;
  }> {
    return this.api.post<{
      paymentId: number;
      paymentCode: string;
      amount: number;
      billDueAmount: number;
      billStatus: string;
      message: string;
    }>('billing/payments', dto);
  }
}
