import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../../core/services/toast.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PaginatePipe, Pagination } from '../../../shared/components/pagination/pagination';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { PharmacyService, Prescription } from '../pharmacy.service';

@Component({
  selector: 'app-prescription-list',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, PageHeader, Pagination, PaginatePipe, Loader, EmptyState, StatusBadge],
  template: `
    <app-page-header title="Prescriptions" subtitle="View and dispense patient prescriptions" icon="bi-prescription">
      <a routerLink="/pharmacy/medicines" class="btn btn-outline-secondary d-flex align-items-center gap-2">
        <i class="bi bi-capsule"></i><span>Medicines</span>
      </a>
    </app-page-header>

    <!-- Filters -->
    <div class="hms-card mb-4 p-3">
      <div class="row g-3 align-items-center">
        <div class="col-md-5">
          <div class="input-group">
            <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-muted"></i></span>
            <input type="text" class="form-control border-start-0 ps-0" placeholder="Search prescription code, notes..."
              [value]="search()" (input)="search.set($any($event.target).value)">
          </div>
        </div>
        <div class="col-md-7 text-md-end"><small class="text-muted-2">{{ filtered().length }} undispensed prescription(s)</small></div>
      </div>
    </div>

    <div class="hms-card">
      @if (loading()) {
        <app-loader [rows]="6" />
      } @else if (!filtered().length) {
        <app-empty-state icon="bi-prescription" title="No pending prescriptions" text="All prescriptions have been dispensed." />
      } @else {
        <div class="table-responsive">
          <table class="table hms-table mb-0 align-middle">
            <thead>
              <tr>
                <th>Code</th><th>Patient</th><th>Doctor</th><th>Date</th><th>Advice Notes</th><th>Status</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (p of filtered() | paginate: page() : pageSize; track p.prescriptionId) {
                <tr>
                  <td><code class="small">{{ p.prescriptionCode }}</code></td>
                  <td>
                    <div class="fw-medium">{{ getPatientName(p) }}</div>
                    @if (getPatientCode(p)) {
                      <div class="text-muted-2 small font-monospace">{{ getPatientCode(p) }}</div>
                    }
                  </td>
                  <td class="text-muted-2 small">{{ getDoctorName(p) }}</td>
                  <td class="small">{{ p.prescriptionDate | date:'mediumDate' }}</td>
                  <td class="small text-muted-2">{{ p.adviceNotes || '—' }}</td>
                  <td><app-status-badge [status]="p.isDispensed ? 'Dispensed' : 'Pending'" context="prescription" /></td>
                  <td class="text-end">
                    <div class="d-inline-flex gap-1">
                      @if (!p.isDispensed) {
                        <button class="btn btn-sm btn-soft-success" (click)="dispense(p)" [disabled]="dispensing() === p.prescriptionId">
                          @if (dispensing() === p.prescriptionId) {
                            <span class="spinner-border spinner-border-sm"></span>
                          } @else {
                            <i class="bi bi-check2-circle me-1"></i>
                          }
                          Mark Dispensed
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [total]="filtered().length" [pageSize]="pageSize" [(page)]="page" />
      }
    </div>
  `,
})
export class PrescriptionList implements OnInit {
  private svc = inject(PharmacyService);
  private toast = inject(ToastService);

  prescriptions = signal<Prescription[]>([]);
  loading = signal(true);
  dispensing = signal<number | null>(null);
  search = signal('');
  page = signal(1);
  pageSize = 10;

  cleanName(name?: string | null): string {
    if (!name) return '';
    return name.replace(/\s*-\s*$/, '').trim();
  }

  getPatientName(p: Prescription): string {
    if (p.patientName) return this.cleanName(p.patientName);
    if (p.patient?.firstName) return this.cleanName(`${p.patient.firstName} ${p.patient.lastName || ''}`);
    return `Patient #${p.patientId}`;
  }

  getPatientCode(p: Prescription): string {
    return p.patientCode || p.patient?.patientCode || '';
  }

  getDoctorName(p: Prescription): string {
    const raw = p.doctorName || (p.doctor?.firstName ? `${p.doctor.firstName} ${p.doctor.lastName || ''}` : '');
    const cleaned = this.cleanName(raw);
    if (!cleaned) return `Doctor #${p.doctorId}`;
    return /^(dr\.|prof\.|assoc\.|asst\.)/i.test(cleaned) ? cleaned : `Dr. ${cleaned}`;
  }

  filtered = computed(() => {
    const t = this.search().toLowerCase();
    return this.prescriptions().filter(p =>
      !t || `${p.prescriptionCode} ${this.getPatientName(p)} ${this.getPatientCode(p)} ${this.getDoctorName(p)} ${p.adviceNotes ?? ''}`.toLowerCase().includes(t)
    );
  });

  ngOnInit() { this.load(); }
  load() {
    this.loading.set(true);
    this.svc.getPrescriptions().subscribe({
      next: (p) => { this.prescriptions.set(p ?? []); this.loading.set(false); },
      error: (e) => { this.toast.apiError(e); this.loading.set(false); },
    });
  }

  dispense(p: Prescription) {
    this.dispensing.set(p.prescriptionId);
    this.svc.dispensePrescription(p.prescriptionId).subscribe({
      next: () => { this.toast.success('Prescription dispensed.'); this.dispensing.set(null); this.load(); },
      error: (e) => { this.toast.apiError(e); this.dispensing.set(null); },
    });
  }
}
