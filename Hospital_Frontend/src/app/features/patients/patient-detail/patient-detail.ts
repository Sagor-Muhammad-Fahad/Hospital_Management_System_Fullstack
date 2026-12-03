import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ToastService } from '../../../core/services/toast.service';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { PatientsService } from '../patients.service';

@Component({
  selector: 'app-patient-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, PageHeader, Loader, StatusBadge],
  template: `
    <app-page-header [title]="patient()?.patientCode ?? 'Patient Detail'" icon="bi-person-vcard">
      <a routerLink="/patients" class="btn btn-outline-secondary btn-sm"><i class="bi bi-arrow-left me-1"></i>Back</a>
    </app-page-header>

    @if (loading()) {
      <app-loader [rows]="5" />
    } @else if (!patient()) {
      <div class="alert alert-warning">Patient not found.</div>
    } @else {
      <div class="row g-4">
        <!-- Profile Summary -->
        <div class="col-lg-4">
          <div class="card hms-card text-center p-4">
            <div class="mx-auto mb-3 rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
                 style="width:80px;height:80px;font-size:2rem;background:var(--hms-gradient-alt);">
              {{ initials() }}
            </div>
            <h5 class="fw-bold mb-0">{{ patient()!.firstName }} {{ patient()!.lastName }}</h5>
            @if (patient()!.firstNameBangla) { <div class="text-muted-2 mb-1">{{ patient()!.firstNameBangla }} {{ patient()!.lastNameBangla }}</div> }
            <code class="small">{{ patient()!.patientCode }}</code>
            <div class="mt-3"><app-status-badge [status]="patient()!.isActive ?? true" /></div>
            <hr class="my-3">
            <div class="text-start small text-muted-2">
              <div class="d-flex gap-2 mb-2"><i class="bi bi-telephone mt-1"></i><span>{{ patient()!.phoneNumber }}</span></div>
              @if (patient()!.email) { <div class="d-flex gap-2 mb-2"><i class="bi bi-envelope mt-1"></i><span>{{ patient()!.email }}</span></div> }
              <div class="d-flex gap-2 mb-2"><i class="bi bi-person mt-1"></i><span>{{ genderLabel() }}, {{ ageStr() }}</span></div>
              @if (patient()!.bloodGroup !== null && patient()!.bloodGroup !== undefined) {
                <div class="d-flex gap-2 mb-2"><i class="bi bi-droplet mt-1"></i>
                  <span class="badge bg-danger-subtle text-danger">Blood: {{ bloodLabel() }}</span></div>
              }
              @if (patient()!.registeredAt) {
                <div class="d-flex gap-2"><i class="bi bi-calendar mt-1"></i>
                  <span>Registered {{ patient()!.registeredAt | date:'mediumDate' }}</span></div>
              }
            </div>
          </div>
          <div class="d-grid gap-2 mt-3">
            <a [routerLink]="['/appointments']" class="btn btn-outline-primary btn-sm">
              <i class="bi bi-calendar2-check me-1"></i>View Appointments
            </a>
            <a [routerLink]="['/medical-records']" class="btn btn-outline-info btn-sm">
              <i class="bi bi-file-earmark-medical me-1"></i>Medical Records
            </a>
          </div>
        </div>

        <!-- Details -->
        <div class="col-lg-8">
          <div class="card hms-card mb-4">
            <div class="card-header border-0 pb-0">
              <h5 class="fw-semibold mb-0"><i class="bi bi-person-vcard me-2 text-primary"></i>Personal Information</h5>
            </div>
            <div class="card-body">
              <div class="row g-3">
                <div class="col-sm-6"><label class="text-muted-2 small">Date of Birth</label><div class="fw-medium">{{ patient()!.dateOfBirth | date:'mediumDate' }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Marital Status</label><div class="fw-medium">{{ patient()!.maritalStatus ?? '—' }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Religion</label><div class="fw-medium">{{ patient()!.religion ?? '—' }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Occupation</label><div class="fw-medium">{{ patient()!.occupation ?? '—' }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">NID Number</label><div class="fw-medium font-monospace">{{ patient()!.nidNumber ?? '—' }}</div></div>
                <div class="col-sm-6"><label class="text-muted-2 small">Birth Cert. No.</label><div class="fw-medium font-monospace">{{ patient()!.birthCertificateNumber ?? '—' }}</div></div>
              </div>
            </div>
          </div>

          <div class="row g-4 mb-4">
            <div class="col-md-6">
              <div class="card hms-card h-100">
                <div class="card-header border-0 pb-0">
                  <h6 class="fw-semibold mb-0"><i class="bi bi-geo-alt me-2 text-info"></i>Present Address</h6>
                </div>
                <div class="card-body">
                  <p class="mb-0 text-muted-2">
                    {{ patient()!.presentAddressLine }}, {{ patient()!.presentUpazila }},
                    {{ patient()!.presentDistrict }}, {{ divisionLabel(patient()!.presentDivision) }}
                  </p>
                </div>
              </div>
            </div>
            <div class="col-md-6">
              <div class="card hms-card h-100">
                <div class="card-header border-0 pb-0">
                  <h6 class="fw-semibold mb-0"><i class="bi bi-house-door me-2 text-success"></i>Permanent Address</h6>
                </div>
                <div class="card-body">
                  <p class="mb-0 text-muted-2">
                    @if (patient()!.permanentAddressLine) {
                      {{ patient()!.permanentAddressLine }}, {{ patient()!.permanentUpazila }},
                      {{ patient()!.permanentDistrict }}, {{ divisionLabel(patient()!.permanentDivision) }}
                    } @else { Same as present address }
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div class="row g-4 mb-4">
            <div class="col-md-6">
              <div class="card hms-card h-100">
                <div class="card-header border-0 pb-0">
                  <h6 class="fw-semibold mb-0"><i class="bi bi-shield-exclamation me-2 text-danger"></i>Emergency Contact</h6>
                </div>
                <div class="card-body">
                  <div class="fw-medium">{{ patient()!.emergencyContactName }}</div>
                  <div class="text-muted-2 small">{{ patient()!.emergencyContactRelation }}</div>
                  <div class="mt-2"><i class="bi bi-telephone text-muted me-1"></i>{{ patient()!.emergencyContactPhone }}</div>
                </div>
              </div>
            </div>
            @if (patient()!.guardianName) {
              <div class="col-md-6">
                <div class="card hms-card h-100">
                  <div class="card-header border-0 pb-0">
                    <h6 class="fw-semibold mb-0"><i class="bi bi-people me-2 text-warning"></i>Guardian</h6>
                  </div>
                  <div class="card-body">
                    <div class="fw-medium">{{ patient()!.guardianName }}</div>
                    <div class="text-muted-2 small">{{ patient()!.guardianRelation }}</div>
                    <div class="mt-2"><i class="bi bi-telephone text-muted me-1"></i>{{ patient()!.guardianPhone }}</div>
                  </div>
                </div>
              </div>
            }
          </div>

          @if (patient()!.allergies || patient()!.chronicConditions) {
            <div class="card hms-card border-warning">
              <div class="card-header border-0 pb-0">
                <h6 class="fw-semibold mb-0 text-warning"><i class="bi bi-heart-pulse me-2"></i>Medical Alerts</h6>
              </div>
              <div class="card-body">
                <div class="row g-3">
                  @if (patient()!.allergies) {
                    <div class="col-md-6">
                      <label class="text-muted-2 small">Known Allergies</label>
                      <div class="fw-medium text-danger">{{ patient()!.allergies }}</div>
                    </div>
                  }
                  @if (patient()!.chronicConditions) {
                    <div class="col-md-6">
                      <label class="text-muted-2 small">Chronic Conditions</label>
                      <div class="fw-medium text-warning">{{ patient()!.chronicConditions }}</div>
                    </div>
                  }
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class PatientDetail implements OnInit {
  private svc = inject(PatientsService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  patient = signal<any>(null);
  loading = signal(true);

  private readonly GENDERS = ['Male', 'Female', 'Other'];
  private readonly BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  private readonly DIVISIONS = ['Dhaka', 'Chittagong', 'Rajshahi', 'Khulna', 'Barisal', 'Sylhet', 'Rangpur', 'Mymensingh'];

  initials() {
    const p = this.patient();
    if (!p) return '?';
    return `${p.firstName?.[0] ?? ''}${p.lastName?.[0] ?? ''}`.toUpperCase();
  }

  genderLabel() {
    const g = this.patient()?.gender;
    if (g === null || g === undefined || g === '') return '';
    const n = Number(g);
    if (!isNaN(n) && this.GENDERS[n]) return this.GENDERS[n];
    return String(g);
  }

  bloodLabel() {
    const bg = this.patient()?.bloodGroup;
    if (bg === null || bg === undefined || bg === '') return '';
    const n = Number(bg);
    if (!isNaN(n) && this.BLOOD_GROUPS[n]) return this.BLOOD_GROUPS[n];
    return String(bg);
  }

  divisionLabel(v: any) {
    if (v === null || v === undefined || v === '') return '';
    const n = Number(v);
    if (!isNaN(n) && this.DIVISIONS[n]) return this.DIVISIONS[n];
    return String(v);
  }

  ageStr() {
    const dob = this.patient()?.dateOfBirth;
    if (!dob) return '';
    const age = new Date().getFullYear() - new Date(dob).getFullYear();
    return `${age} yrs`;
  }

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.svc.getById(id).subscribe({
      next: (p) => { this.patient.set(p); this.loading.set(false); },
      error: (e) => { this.toast.apiError(e); this.loading.set(false); },
    });
  }
}
