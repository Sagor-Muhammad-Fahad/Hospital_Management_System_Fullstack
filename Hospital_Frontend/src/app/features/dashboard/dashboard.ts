import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/services/i18n.service';
import { initials, toDateInput } from '../../core/utils/helpers';
import { ChartComponent } from '../../shared/components/chart/chart';
import { StatCard } from '../../shared/components/stat-card/stat-card';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { BnNumberPipe, TranslatePipe } from '../../shared/pipes/translate.pipe';

interface BillingDashboard {
  todaysRevenue: number;
  thisMonthRevenue: number;
  thisYearRevenue: number;
  totalOutstanding: number;
  unpaidBillCount: number;
  partiallyPaidBillCount: number;
  todaysBillsCreated: number;
  todaysPaymentsReceived: number;
}
interface DailyRevenue { date: string; totalBilled: number; totalCollected: number; }
interface PaymentMethodSummary { paymentMethod: string; totalAmount: number; transactionCount: number; }
interface TodayAppointment {
  appointmentId: number;
  appointmentCode: string;
  patientName: string;
  doctorName: string;
  departmentName: string;
  appointmentTime: string;
  status: string | number;
  tokenNumber?: number;
}
interface RecentPatient {
  patientId: number;
  patientCode: string;
  firstName: string;
  lastName: string;
  gender: string | number;
  phoneNumber: string;
  registeredAt: string;
}

const STAFF = ['Admin', 'Doctor', 'Receptionist', 'Nurse'];

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe, StatCard, ChartComponent, StatusBadge, TranslatePipe, BnNumberPipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private api = inject(ApiService);
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);

  readonly loading = signal(true);
  readonly billing = signal<BillingDashboard | null>(null);
  readonly daily = signal<DailyRevenue[]>([]);
  readonly methods = signal<PaymentMethodSummary[]>([]);
  readonly today = signal<TodayAppointment[]>([]);
  readonly recent = signal<RecentPatient[]>([]);
  readonly counts = signal({ patients: 0, doctors: 0, departments: 0, beds: 0, lowStock: 0, pendingLab: 0 });

  readonly isStaff = computed(() => this.auth.hasRole(...STAFF));
  readonly isFinance = computed(() => this.auth.hasRole('Admin', 'Accountant'));
  readonly initials = initials;
  readonly now = new Date();

  cleanName(name?: string | null): string {
    if (!name) return '';
    return name.replace(/\s*-\s*$/, '').trim();
  }

  readonly revenueLabels = computed(() => {
    this.i18n.lang();
    return this.daily().map((d) =>
      new Date(d.date).toLocaleDateString(this.i18n.isBangla() ? 'bn-BD' : 'en-US', { weekday: 'short', day: 'numeric' }),
    );
  });
  readonly revenueSets = computed(() => {
    this.i18n.lang();
    return [
      { label: this.i18n.t('dashboard.collected'), data: this.daily().map((d) => d.totalCollected) },
      { label: this.i18n.t('dashboard.billed'), data: this.daily().map((d) => d.totalBilled) },
    ];
  });
  readonly methodLabels = computed(() => {
    this.i18n.lang();
    return this.methods().map((m) => this.i18n.translateText(m.paymentMethod));
  });
  readonly methodSets = computed(() => [{ data: this.methods().map((m) => m.totalAmount) }]);

  readonly statusGroups = computed(() => {
    this.i18n.lang();
    const map = new Map<string, number>();
    for (const a of this.today()) {
      const k = this.i18n.translateText(String(a.status ?? 'Unknown'));
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return { labels: [...map.keys()], data: [...map.values()] };
  });
  readonly statusSets = computed(() => [{ data: this.statusGroups().data }]);

  ngOnInit(): void {
    const has = (...r: string[]) => this.auth.hasRole(...r);
    const safe = <T>(obs: Observable<T>, fallback: T): Observable<T> => obs.pipe(catchError(() => of(fallback)));
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - 6);

    forkJoin({
      billing: has('Admin', 'Accountant') ? safe(this.api.get<BillingDashboard>('billing/dashboard'), null) : of(null),
      daily: has('Admin', 'Accountant')
        ? safe(this.api.get<DailyRevenue[]>('billing/revenue/daily', { from: toDateInput(from), to: toDateInput(to) }), [])
        : of([]),
      methods: has('Admin', 'Accountant') ? safe(this.api.get<PaymentMethodSummary[]>('billing/summary/payment-methods'), []) : of([]),
      today: has(...STAFF) ? safe(this.api.get<TodayAppointment[]>('appointment/today'), []) : of([]),
      recent: has(...STAFF) ? safe(this.api.get<RecentPatient[]>('patient/recent', { count: 6 }), []) : of([]),
      patients: has(...STAFF) ? safe(this.api.get<unknown[]>('patient'), []) : of([]),
      doctors: safe(this.api.get<unknown[]>('doctor/available'), []),
      departments: safe(this.api.get<unknown[]>('department'), []),
      beds: has(...STAFF) ? safe(this.api.get<unknown[]>('ward/beds/available'), []) : of([]),
      lowStock: has('Admin', 'Pharmacist') ? safe(this.api.get<unknown[]>('pharmacy/stock/low'), []) : of([]),
      pendingLab: has('Admin', 'Doctor', 'LabTechnician') ? safe(this.api.get<unknown[]>('lab/orders/pending'), []) : of([]),
    }).subscribe((r) => {
      this.billing.set(r.billing);
      this.daily.set(r.daily ?? []);
      this.methods.set(r.methods ?? []);
      this.today.set(r.today ?? []);
      this.recent.set(r.recent ?? []);
      this.counts.set({
        patients: r.patients?.length ?? 0,
        doctors: r.doctors?.length ?? 0,
        departments: r.departments?.length ?? 0,
        beds: r.beds?.length ?? 0,
        lowStock: r.lowStock?.length ?? 0,
        pendingLab: r.pendingLab?.length ?? 0,
      });
      this.loading.set(false);
    });
  }

  money(v: number | null | undefined): string {
    const n = Number(v ?? 0).toLocaleString(this.i18n.isBangla() ? 'bn-BD' : 'en-US', { maximumFractionDigits: 0 });
    return '৳ ' + n;
  }

  time(t: string | null | undefined): string {
    if (!t) return '';
    // TimeSpan "14:30:00" -> "02:30 PM"
    const [h, m] = t.split(':').map(Number);
    const d = new Date();
    d.setHours(h || 0, m || 0);
    return d.toLocaleTimeString(this.i18n.isBangla() ? 'bn-BD' : 'en-US', { hour: '2-digit', minute: '2-digit' });
  }
}
