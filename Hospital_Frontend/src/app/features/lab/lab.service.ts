import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { UserDto } from '../../core/models/auth.models';
import { ApiService } from '../../core/services/api.service';

export interface LabTest {
  labTestId: number;
  testName: string;
  testCode: string;
  category?: string | null;
  sampleType?: string | null;
  price: number;
  normalRangeMin?: number | null;
  normalRangeMax?: number | null;
  unit?: string | null;
  turnaroundTimeHours?: number | null;
  isActive: boolean;
}

export interface CreateLabTestDto {
  testName: string;
  testCode: string;
  category?: string;
  sampleType?: string;
  price: number;
  normalRangeMin?: number | null;
  normalRangeMax?: number | null;
  unit?: string;
  turnaroundTimeHours?: number | null;
}

export interface UpdateLabTestDto {
  testName: string;
  category?: string;
  sampleType?: string;
  price: number;
  normalRangeMin?: number | null;
  normalRangeMax?: number | null;
  unit?: string;
  turnaroundTimeHours?: number | null;
  isActive: boolean;
}

export type LabOrderStatus = 'Ordered' | 'SampleCollected' | 'InProgress' | 'Completed' | 'Cancelled';

export interface LabOrderItem {
  labOrderItemId: number;
  labOrderId?: number;
  labTestId: number;
  testName?: string;
  testCode?: string;
  price: number;
  status: string;
  createdAt?: string;
  labTest?: LabTest;
}

export interface LabResult {
  labResultId: number;
  labOrderId: number;
  labTestId: number;
  testName?: string;
  testCode?: string;
  normalRangeMin?: number | null;
  normalRangeMax?: number | null;
  unit?: string | null;
  resultValue?: string | null;
  resultNotes?: string | null;
  isAbnormal: boolean;
  verifiedByUserId?: number | null;
  resultDate?: string | null;
  status: string | number;
}

export interface LabOrderSummary {
  labOrderId: number;
  labOrderCode: string;
  patientId: number;
  patientName: string;
  patientCode: string;
  doctorId?: number;
  doctorName?: string;
  orderDate: string;
  status: string | number;
  totalAmount: number;
  isPaid: boolean;
  sampleCollectedAt?: string | null;
  sampleCollectedBy?: string | number | null;
  items?: LabOrderItem[];
}

export interface LabOrderDetailResponse {
  order: {
    labOrderId: number;
    labOrderCode: string;
    patientId: number;
    patientName: string;
    patientCode: string;
    doctorId: number;
    doctorName: string;
    medicalRecordId?: number | null;
    orderDate: string;
    status: string | number;
    totalAmount: number;
    isPaid: boolean;
    sampleCollectedAt?: string | null;
    sampleCollectedBy?: string | number | null;
  };
  items: LabOrderItem[];
  results: LabResult[];
}

export interface CreateLabOrderDto {
  labOrderCode: string;
  patientId: number;
  doctorId: number;
  medicalRecordId?: number | null;
  testIds: number[];
}

export interface CreateLabResultDto {
  labOrderId: number;
  labTestId: number;
  resultValue: string;
  resultNotes?: string;
  isAbnormal: boolean;
}

export interface PatientLookup {
  patientId: number;
  patientCode: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
}

export interface DoctorLookup {
  doctorId: number;
  doctorCode: string;
  firstName: string;
  lastName: string;
  designation?: string;
  specialization?: string;
}

export interface VerifyOnlineReportRequest {
  uhid: string;
  mobileNumber: string;
}

export interface LinkedPatientLookup {
  patientId: number;
  uhid: string;
  fullName: string;
  fullNameBangla?: string | null;
  maskedMobile: string;
  totalReports: number;
  publishedReports: number;
}

export interface OnlineReportPatientSummary {
  patientId: number;
  uhid: string;
  fullName: string;
  fullNameBangla?: string | null;
  gender: string;
  age: number;
  maskedMobile: string;
}

export interface OnlineReportTestItem {
  labTestId: number;
  testCode: string;
  testName: string;
  category?: string | null;
  sampleType?: string | null;
  itemStatus: string;
  resultStatus: string;
  resultValue?: string | null;
  unit?: string | null;
  referenceRange?: string | null;
  isAbnormal: boolean;
}

export interface OnlineLabReportItem {
  labOrderId: number;
  reportNumber: string;
  testNames: string;
  tests: OnlineReportTestItem[];
  doctorName: string;
  testDate: string;
  sampleCollectedAt?: string | null;
  publishedDate?: string | null;
  orderStatus: string;
  reportStatus: string;
  isReady: boolean;
  isDownloadable: boolean;
  hasMissingFile: boolean;
  isPaid: boolean;
  totalTests: number;
  completedTests: number;
  verifiedTests: number;
  fileName: string;
}

export interface VerifyOnlineReportResponse {
  verificationToken: string;
  expiresAt: string;
  patient: OnlineReportPatientSummary;
  reports: OnlineLabReportItem[];
}

export function normalizeUhidInput(raw: string | null | undefined): string {
  if (!raw) return '';
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  const ascii = raw
    .replace(/[০-৯]/g, (ch) => String(bnDigits.indexOf(ch)))
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
  const m = /^([A-Z]{1,4})(\d{3,10})$/.exec(ascii);
  if (m && (m[1] === 'PAT' || m[1] === 'P' || m[1] === 'UHID')) {
    return `${m[1]}-${m[2]}`;
  }
  return ascii;
}

export function normalizeBdMobileInput(raw: string | null | undefined): string {
  if (!raw) return '';
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  let cleaned = raw
    .replace(/[০-৯]/g, (ch) => String(bnDigits.indexOf(ch)))
    .trim()
    .replace(/[\s\-().]/g, '');

  if (cleaned.startsWith('+880')) {
    cleaned = '0' + cleaned.slice(4);
  } else if (cleaned.startsWith('00880')) {
    cleaned = '0' + cleaned.slice(5);
  } else if (cleaned.startsWith('880') && cleaned.length === 13) {
    cleaned = '0' + cleaned.slice(3);
  } else if (cleaned.length === 10 && /^1[3-9]\d{8}$/.test(cleaned)) {
    cleaned = '0' + cleaned;
  }
  return cleaned;
}

@Injectable({ providedIn: 'root' })
export class LabService {
  private api = inject(ApiService);
  private http = inject(HttpClient);

  // ── Tests Catalog ────────────────────────────────────────────────
  getTests(): Observable<LabTest[]> {
    return this.api.get<LabTest[]>('lab/tests');
  }

  getTestById(id: number): Observable<LabTest> {
    return this.api.get<LabTest>(`lab/tests/${id}`);
  }

  searchTests(term: string): Observable<LabTest[]> {
    return this.api.get<LabTest[]>('lab/tests/search', { term });
  }

  getTestsByCategory(category: string): Observable<LabTest[]> {
    return this.api.get<LabTest[]>(`lab/tests/category/${encodeURIComponent(category)}`);
  }

  createTest(dto: CreateLabTestDto): Observable<{ labTestId: number; message: string }> {
    return this.api.post<{ labTestId: number; message: string }>('lab/tests', dto);
  }

  updateTest(id: number, dto: UpdateLabTestDto): Observable<{ message: string }> {
    return this.api.put<{ message: string }>(`lab/tests/${id}`, dto);
  }

  // ── Lab Orders ───────────────────────────────────────────────────
  getPendingOrders(): Observable<LabOrderSummary[]> {
    return this.api.get<LabOrderSummary[]>('lab/orders/pending');
  }

  getOrderById(id: number): Observable<LabOrderDetailResponse> {
    return this.api.get<LabOrderDetailResponse>(`lab/orders/${id}`);
  }

  getOrdersByPatient(patientId: number): Observable<LabOrderSummary[]> {
    return this.api.get<LabOrderSummary[]>(`lab/orders/patient/${patientId}`);
  }

  getOrdersByDoctor(doctorId: number): Observable<LabOrderSummary[]> {
    return this.api.get<LabOrderSummary[]>(`lab/orders/doctor/${doctorId}`);
  }

  getOrdersByStatus(status: string | number): Observable<LabOrderSummary[]> {
    return this.api.get<LabOrderSummary[]>(`lab/orders/status/${status}`);
  }

  createOrder(dto: CreateLabOrderDto): Observable<{ labOrderId: number; labOrderCode: string; totalAmount: number; message: string }> {
    return this.api.post<{ labOrderId: number; labOrderCode: string; totalAmount: number; message: string }>('lab/orders', dto);
  }

  updateOrderStatus(id: number, status: string | number): Observable<{ message: string }> {
    return this.api.put<{ message: string }>(`lab/orders/${id}/status`, { status });
  }

  markOrderPaid(id: number): Observable<{ message: string }> {
    return this.api.put<{ message: string }>(`lab/orders/${id}/payment`, {});
  }

  // ── Lab Results ──────────────────────────────────────────────────
  getPendingResults(): Observable<LabResult[]> {
    return this.api.get<LabResult[]>('lab/results/pending');
  }

  getAbnormalResults(): Observable<LabResult[]> {
    return this.api.get<LabResult[]>('lab/results/abnormal');
  }

  getResultById(id: number): Observable<LabResult> {
    return this.api.get<LabResult>(`lab/results/${id}`);
  }

  getResultsByOrder(labOrderId: number): Observable<LabResult[]> {
    return this.api.get<LabResult[]>(`lab/results/order/${labOrderId}`);
  }

  createResult(dto: CreateLabResultDto): Observable<{ labResultId: number; message: string }> {
    return this.api.post<{ labResultId: number; message: string }>('lab/results', dto);
  }

  verifyResult(id: number): Observable<{ message: string }> {
    return this.api.put<{ message: string }>(`lab/results/${id}/verify`);
  }

  // ── Lookups ──────────────────────────────────────────────────────
  getPatients(): Observable<PatientLookup[]> {
    return this.api.get<PatientLookup[]>('patient');
  }

  getAvailableDoctors(): Observable<DoctorLookup[]> {
    return this.api.get<DoctorLookup[]>('doctor/available');
  }

  // ── Online Lab Reports (Patient Portal) ──────────────────────────
  getMyLinkedPatients(): Observable<LinkedPatientLookup[]> {
    return this.api.get<LinkedPatientLookup[]>('lab/online-reports/my-patients').pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status !== 404) return throwError(() => err);
        return this.api.get<UserDto>('auth/me').pipe(
          switchMap((me) => {
            const normPhone = normalizeBdMobileInput(me.phoneNumber);
            if (!normPhone) return of([]);
            return this.api.get<any[]>('patient/search', { term: normPhone }).pipe(
              map((patients) =>
                (patients ?? [])
                  .filter(
                    (p) =>
                      (p.userId && p.userId === me.userId) ||
                      (!p.userId &&
                        (normalizeBdMobileInput(p.phoneNumber) === normPhone ||
                          (p.email && me.email && p.email.toLowerCase() === me.email.toLowerCase()))),
                  )
                  .map((p) => ({
                    patientId: p.patientId,
                    uhid: p.patientCode,
                    fullName: `${p.firstName ?? ''} ${p.lastName ?? ''}`.trim(),
                    fullNameBangla: p.firstNameBangla ? `${p.firstNameBangla} ${p.lastNameBangla ?? ''}`.trim() : null,
                    maskedMobile: this.maskMobile(p.phoneNumber),
                    totalReports: 0,
                    publishedReports: 0,
                  })),
              ),
              catchError(() => of([])),
            );
          }),
          catchError(() => of([])),
        );
      }),
    );
  }

  verifyOnlineReports(dto: VerifyOnlineReportRequest): Observable<VerifyOnlineReportResponse> {
    const normalizedUhid = normalizeUhidInput(dto.uhid);
    const normalizedMobile = normalizeBdMobileInput(dto.mobileNumber);

    return this.api
      .post<VerifyOnlineReportResponse>('lab/online-reports/verify', {
        uhid: normalizedUhid,
        mobileNumber: normalizedMobile,
      })
      .pipe(
        catchError((err: HttpErrorResponse) => {
          if (err.status !== 404) return throwError(() => err);
          return this.verifyOnlineReportsFallback(normalizedUhid, normalizedMobile);
        }),
      );
  }

  downloadOnlineReport(labOrderId: number, verificationToken: string): Observable<Blob> {
    const url = `${this.api.baseUrl}/lab/online-reports/${labOrderId}/download`;
    const headers = new HttpHeaders({
      'X-Report-Verification-Token': verificationToken,
    });
    return this.http
      .get(url, {
        headers,
        params: { token: verificationToken },
        responseType: 'blob',
      })
      .pipe(
        catchError((err: HttpErrorResponse) => {
          if (err.status !== 404 || !verificationToken.startsWith('LOCAL-VERIFIED:')) {
            return throwError(() => err);
          }
          return this.getOrderById(labOrderId).pipe(
            map((detail) => this.buildFallbackPdfBlob(detail)),
          );
        }),
      );
  }

  private verifyOnlineReportsFallback(
    normalizedUhid: string,
    normalizedMobile: string,
  ): Observable<VerifyOnlineReportResponse> {
    const genericErr = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: {
              message:
                'Unable to verify patient details. Please check your UHID and registered mobile number, and ensure this patient record is linked to your account.',
            },
          }),
      );

    return forkJoin({
      me: this.api.get<UserDto>('auth/me'),
      candidates: this.api.get<any[]>('patient/search', { term: normalizedUhid }).pipe(catchError(() => of([]))),
    }).pipe(
      switchMap(({ me, candidates }) => {
        const compactUhid = normalizedUhid.replace(/-/g, '');
        const patient = (candidates ?? []).find(
          (p) =>
            String(p.patientCode ?? '').toUpperCase() === normalizedUhid ||
            String(p.patientCode ?? '')
              .replace(/-/g, '')
              .toUpperCase() === compactUhid,
        );
        if (!patient) return genericErr();

        const patMobile = normalizeBdMobileInput(patient.phoneNumber);
        const patAltMobile = normalizeBdMobileInput(patient.alternatePhoneNumber);
        if (patMobile !== normalizedMobile && patAltMobile !== normalizedMobile) {
          return genericErr();
        }

        const userMobile = normalizeBdMobileInput(me.phoneNumber);
        const isAdminOrTech = (me.roles ?? []).some((r) => r === 'Admin' || r === 'LabTechnician');
        const isLinkedToMe =
          (patient.userId && patient.userId === me.userId) ||
          (!patient.userId &&
            (patMobile === userMobile ||
              (patient.email && me.email && String(patient.email).toLowerCase() === String(me.email).toLowerCase()) ||
              isAdminOrTech));

        if (!isLinkedToMe) {
          return genericErr();
        }

        return this.getOrdersByPatient(patient.patientId).pipe(
          catchError(() => of([] as LabOrderSummary[])),
          switchMap((orders) => {
            if (!orders || orders.length === 0) {
              return of({ patient, details: [] as LabOrderDetailResponse[] });
            }
            return forkJoin(
              orders.map((o) =>
                this.getOrderById(o.labOrderId).pipe(
                  catchError(() =>
                    of({
                      order: {
                        labOrderId: o.labOrderId,
                        labOrderCode: o.labOrderCode,
                        patientId: o.patientId,
                        patientName: `${patient.firstName ?? ''} ${patient.lastName ?? ''}`.trim(),
                        patientCode: patient.patientCode,
                        doctorId: o.doctorId ?? 0,
                        doctorName: o.doctorName ?? 'Duty Physician',
                        orderDate: o.orderDate,
                        status: o.status,
                        totalAmount: o.totalAmount,
                        isPaid: o.isPaid,
                        sampleCollectedAt: o.sampleCollectedAt,
                      },
                      items: o.items ?? [],
                      results: [],
                    } as LabOrderDetailResponse),
                  ),
                ),
              ),
            ).pipe(map((details) => ({ patient, details })));
          }),
          map(({ patient: pat, details }) => {
            const reports: OnlineLabReportItem[] = details.map((d) => {
              const orderStatusStr = String(d.order.status ?? 'Ordered');
              const isCompletedOrder =
                orderStatusStr.toLowerCase() === 'completed' || orderStatusStr === '3';
              const results = d.results ?? [];
              const hasVerified = results.some(
                (r) => String(r.status).toLowerCase() === 'verified' || String(r.status) === '2',
              );
              const allVerified =
                results.length > 0 &&
                results.every(
                  (r) => String(r.status).toLowerCase() === 'verified' || String(r.status) === '2',
                );
              const isReady = isCompletedOrder && hasVerified && allVerified;

              const tests: OnlineReportTestItem[] = (d.items ?? []).map((item) => {
                const res = results.find((r) => r.labTestId === item.labTestId);
                const unit = res?.unit ?? item.labTest?.unit ?? null;
                const min = res?.normalRangeMin ?? item.labTest?.normalRangeMin;
                const max = res?.normalRangeMax ?? item.labTest?.normalRangeMax;
                const refRange =
                  min !== null && min !== undefined && max !== null && max !== undefined
                    ? `${min} – ${max}${unit ? ' ' + unit : ''}`
                    : null;
                return {
                  labTestId: item.labTestId,
                  testCode: item.testCode ?? item.labTest?.testCode ?? `T-${item.labTestId}`,
                  testName: item.testName ?? item.labTest?.testName ?? `Test #${item.labTestId}`,
                  category: item.labTest?.category ?? null,
                  sampleType: item.labTest?.sampleType ?? null,
                  itemStatus: item.status,
                  resultStatus: res ? String(res.status) : 'Pending',
                  resultValue: res?.resultValue ?? null,
                  unit,
                  referenceRange: refRange,
                  isAbnormal: !!res?.isAbnormal,
                };
              });

              const latestResultDate =
                results
                  .map((r) => r.resultDate)
                  .filter(Boolean)
                  .sort()
                  .pop() ?? d.order.orderDate;

              return {
                labOrderId: d.order.labOrderId,
                reportNumber: d.order.labOrderCode,
                testNames: tests.map((t) => t.testName).join(', ') || 'Laboratory Investigation',
                tests,
                doctorName: d.order.doctorName || 'Duty Physician',
                testDate: d.order.orderDate,
                sampleCollectedAt: d.order.sampleCollectedAt ?? null,
                publishedDate: isReady ? latestResultDate : null,
                orderStatus: orderStatusStr,
                reportStatus: isReady
                  ? 'Published'
                  : isCompletedOrder && results.length > 0
                    ? 'Pending Verification'
                    : orderStatusStr,
                isReady,
                isDownloadable: isReady,
                hasMissingFile: false,
                isPaid: !!d.order.isPaid,
                totalTests: Math.max(tests.length, 1),
                completedTests: tests.filter((t) => t.itemStatus === 'Completed').length,
                verifiedTests: results.filter(
                  (r) => String(r.status).toLowerCase() === 'verified' || String(r.status) === '2',
                ).length,
                fileName: `IsDBCare_LabReport_${d.order.labOrderCode}_${pat.patientCode}.pdf`,
              };
            });

            const dob = pat.dateOfBirth ? new Date(pat.dateOfBirth) : null;
            const age = dob
              ? Math.max(0, new Date().getFullYear() - dob.getFullYear())
              : 0;

            return {
              verificationToken: `LOCAL-VERIFIED:${me.userId}:${pat.patientId}:${Date.now()}`,
              expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
              patient: {
                patientId: pat.patientId,
                uhid: pat.patientCode,
                fullName: `${pat.firstName ?? ''} ${pat.lastName ?? ''}`.trim(),
                fullNameBangla: pat.firstNameBangla
                  ? `${pat.firstNameBangla} ${pat.lastNameBangla ?? ''}`.trim()
                  : null,
                gender: String(pat.gender ?? 'Male'),
                age,
                maskedMobile: this.maskMobile(pat.phoneNumber),
              },
              reports,
            };
          }),
        );
      }),
    );
  }

  private maskMobile(phone?: string | null): string {
    const norm = normalizeBdMobileInput(phone);
    if (!norm || norm.length < 7) return '01*********';
    return `${norm.slice(0, 3)}*****${norm.slice(-3)}`;
  }

  private buildFallbackPdfBlob(detail: LabOrderDetailResponse): Blob {
    const order = detail.order;
    const results = detail.results ?? [];
    const lines: string[] = [];
    lines.push('0.04 0.14 0.25 rg 36 752 523 58 re f');
    lines.push('0.05 0.58 0.53 rg 36 747 523 5 re f');
    const text = (font: string, size: number, x: number, y: number, str: string, color = '0.1 0.15 0.22 rg') => {
      const safe = str.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[^\x20-\x7E]/g, ' ');
      lines.push(`BT ${color} /${font} ${size} Tf ${x} ${y} Td (${safe}) Tj ET`);
    };
    text('F2', 18, 50, 786, 'IsDBCare Hospital', '1 1 1 rg');
    text('F1', 9.5, 50, 770, 'General Hospital & Diagnostic Center | Department of Laboratory Medicine', '0.85 0.95 0.94 rg');
    text('F2', 12, 412, 784, 'LABORATORY REPORT', '1 1 1 rg');
    text('F1', 9, 412, 769, `Order: ${order.labOrderCode}`, '0.85 0.95 0.94 rg');
    text('F2', 10, 48, 705, `Patient: ${order.patientName} (UHID: ${order.patientCode})`);
    text('F1', 9.5, 48, 690, `Ref. Doctor: ${order.doctorName} | Order Date: ${new Date(order.orderDate).toLocaleDateString()}`);

    let y = 640;
    lines.push(`0.06 0.20 0.34 rg 36 ${y} 523 20 re f`);
    text('F2', 9, 44, y + 6, 'CODE', '1 1 1 rg');
    text('F2', 9, 105, y + 6, 'INVESTIGATION', '1 1 1 rg');
    text('F2', 9, 290, y + 6, 'RESULT', '1 1 1 rg');
    text('F2', 9, 415, y + 6, 'REF. RANGE', '1 1 1 rg');
    text('F2', 9, 505, y + 6, 'FLAG', '1 1 1 rg');
    y -= 22;

    for (const r of results) {
      text('F2', 8.5, 44, y, String(r.testCode ?? ''));
      text('F1', 9, 105, y, String(r.testName ?? '').slice(0, 32));
      text('F2', 9, 290, y, `${r.resultValue ?? ''} ${r.unit ?? ''}`.trim().slice(0, 22));
      text('F1', 8.5, 415, y, r.normalRangeMin != null ? `${r.normalRangeMin}-${r.normalRangeMax}` : 'Clinical');
      text('F2', 8, 505, y, r.isAbnormal ? 'ABNORMAL' : 'NORMAL');
      y -= 20;
    }

    const stream = lines.join('\n');
    const objs = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
      '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
      `6 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    ];
    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [];
    for (const o of objs) {
      offsets.push(pdf.length);
      pdf += o;
    }
    const xrefPos = pdf.length;
    pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) {
      pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
    return new Blob([pdf], { type: 'application/pdf' });
  }
}
