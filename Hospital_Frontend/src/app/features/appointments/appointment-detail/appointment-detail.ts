import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { APPOINTMENT_STATUS_LABELS, APPOINTMENT_TYPE_LABELS, Appointment, AppointmentsService } from '../appointments.service';

@Component({
  selector: 'app-appointment-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, PageHeader, Loader, StatusBadge],
  template: `
    <app-page-header [title]="appt()?.appointmentCode ?? 'Appointment Detail'" icon="bi-calendar2-check">
      <a routerLink="/appointments" class="btn btn-outline-secondary btn-sm">
        <i class="bi bi-arrow-left me-1"></i>Back
      </a>
    </app-page-header>

    @if (loading()) {
      <app-loader [rows]="4" />
    } @else if (!appt()) {
      <div class="alert alert-warning">Appointment not found.</div>
    } @else {
      <div class="row g-4">
        <div class="col-lg-8">
          <div class="card hms-card">
            <div class="card-header border-0 pb-0">
              <h5 class="fw-semibold mb-0"><i class="bi bi-info-circle me-2 text-primary"></i>Appointment Details</h5>
            </div>
            <div class="card-body">
              <div class="row g-3">
                <div class="col-sm-6"><label class="text-muted-2 small">Code</label><div class="fw-medium"><code>{{ appt()!.appointmentCode }}</code></div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Status</label><div><app-status-badge [status]="appt()!.status" context="appointment" /></div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Patient</label><div class="fw-medium">{{ cleanName(appt()!.patientName) }}</div><div class="text-muted-2 small">{{ appt()!.patientCode }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Doctor</label><div class="fw-medium">{{ formatDoctorName(appt()!.doctorName) }}</div><div class="text-muted-2 small">{{ appt()!.departmentName }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Date</label><div class="fw-medium">{{ appt()!.appointmentDate | date:'longDate' }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Time</label><div class="fw-medium">{{ appt()!.appointmentTime }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Type & Fee</label><div class="fw-medium">{{ typeLabel(appt()!.appointmentType) }} — ৳{{ appt()!.consultationFee ?? 0 }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Queue Token</label><div class="fw-medium">{{ appt()!.tokenNumber ? '#' + appt()!.tokenNumber : '—' }}</div></div>
                @if (appt()!.reasonForVisit || appt()!.chiefComplaint) {
                  <div class="col-12"><label class="text-muted-2 small">Reason for Visit</label><p class="mb-0">{{ appt()!.reasonForVisit ?? appt()!.chiefComplaint }}</p></div>
                }
                @if (appt()!.notes) {
                  <div class="col-12"><label class="text-muted-2 small">Notes</label><p class="mb-0 text-muted-2">{{ appt()!.notes }}</p></div>
                }
              </div>
            </div>
          </div>
        </div>
        <div class="col-lg-4">
          <div class="card hms-card">
            <div class="card-body">
              <h6 class="fw-semibold mb-3">Quick Actions</h6>
              <div class="d-grid gap-2">
                <a [routerLink]="['/patients', appt()!.patientId]" class="btn btn-outline-primary btn-sm">
                  <i class="bi bi-person me-1"></i>View Patient Profile
                </a>
                <a [routerLink]="['/doctors', appt()!.doctorId]" class="btn btn-outline-info btn-sm">
                  <i class="bi bi-person-badge me-1"></i>View Doctor Profile
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class AppointmentDetail implements OnInit {
  private svc = inject(AppointmentsService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  appt = signal<Appointment | null>(null);
  loading = signal(true);

  cleanName(name?: string | null): string {
    if (!name) return '';
    return name.replace(/\s*-\s*$/, '').trim();
  }

  formatDoctorName(name?: string | null): string {
    const cleaned = this.cleanName(name);
    if (!cleaned) return '';
    return /^(dr\.|prof\.|assoc\.|asst\.)/i.test(cleaned) ? cleaned : `Dr. ${cleaned}`;
  }

  typeLabel(v: string | number) {
    if (typeof v === 'string' && isNaN(Number(v))) return v;
    return APPOINTMENT_TYPE_LABELS[Number(v)] ?? String(v);
  }
  statusLabel(v: string | number) { return APPOINTMENT_STATUS_LABELS[Number(v)] ?? String(v); }

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.svc.getById(id).subscribe({
      next: (a) => { this.appt.set(a); this.loading.set(false); },
      error: (e) => { this.toast.apiError(e); this.loading.set(false); },
    });
  }
}
