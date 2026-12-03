import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PaginatePipe, Pagination } from '../../../shared/components/pagination/pagination';
import { Department, DepartmentsService } from '../../departments/departments.service';
import { AvailableDoctorUser, Doctor, DoctorsService, getDoctorFallbackAvatar } from '../doctors.service';

@Component({
  selector: 'app-doctor-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink,
    PageHeader, Pagination, PaginatePipe, Loader, EmptyState],
  template: `
    <app-page-header title="Doctors" subtitle="View and manage specialist medical staff" icon="bi-person-badge">
      @if (isAdmin()) {
        <button class="btn btn-gradient d-flex align-items-center gap-2" (click)="openCreate()">
          <i class="bi bi-person-plus-fill"></i><span>Add Doctor</span>
        </button>
      }
    </app-page-header>

    <div class="hms-card mb-4 p-3">
      <div class="row g-3 align-items-center">
        <div class="col-md-4">
          <div class="input-group">
            <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-muted"></i></span>
            <input type="text" class="form-control border-start-0 ps-0" placeholder="Search doctors, specialization, hospital..."
              [value]="search()" (input)="onSearch($any($event.target).value)">
          </div>
        </div>
        <div class="col-md-3">
          <select class="form-select hms-input" [value]="deptFilter()" (change)="deptFilter.set(+$any($event.target).value); page.set(1)">
            <option [value]="0">All Departments</option>
            @for (dept of departments(); track dept.departmentId) {
              <option [value]="dept.departmentId">{{ dept.departmentName }}</option>
            }
          </select>
        </div>
        <div class="col-md-3">
          <div class="btn-group btn-group-sm" role="group">
            <button type="button" class="btn" [class.btn-primary]="!availOnly()" [class.btn-outline-secondary]="availOnly()"
              (click)="availOnly.set(false)">All</button>
            <button type="button" class="btn" [class.btn-success]="availOnly()" [class.btn-outline-secondary]="!availOnly()"
              (click)="availOnly.set(true)">Available</button>
          </div>
        </div>
        <div class="col-md-2 text-md-end">
          <small class="text-muted-2">{{ filtered().length }} doctor(s)</small>
        </div>
      </div>
    </div>

    @if (loading()) {
      <div class="row g-4">
        <app-loader [rows]="4" />
      </div>
    } @else if (!filtered().length) {
      <div class="row g-4">
        <app-empty-state icon="bi-person-badge" title="No doctors found" text="Click 'Add Doctor' to register medical staff." />
      </div>
    } @else {
      <div class="doctor-cards-grid">
        @for (doc of filtered() | paginate: page() : pageSize; track doc.doctorId) {
          <div class="doctor-grid-item">
            <div class="card hms-card h-100 doctor-card d-flex flex-column">
              <div class="card-body p-3 p-sm-4 d-flex flex-column">
                <!-- Top Row: Avatar + Name + Available Badge -->
                <div class="doctor-top d-flex align-items-start gap-3 mb-2 min-w-0">
                  <img [src]="avatarUrl(doc)" [alt]="doc.firstName"
                       (error)="onImgError($event, doc.gender)"
                       class="doctor-avatar rounded-circle flex-shrink-0 border shadow-sm">
                  <div class="doctor-identity min-w-0 flex-grow-1">
                    <div class="doctor-header">
                      <a [routerLink]="['/doctors', doc.doctorId]"
                         class="doctor-name-en fw-bold text-reset text-decoration-none hover-primary"
                         [title]="doc.firstName + ' ' + doc.lastName">
                        {{ doc.firstName }} {{ doc.lastName }}
                      </a>
                      <span class="badge rounded-pill doctor-status-badge"
                            [class.bg-success-subtle]="doc.isAvailable" [class.text-success]="doc.isAvailable"
                            [class.border-success-subtle]="doc.isAvailable"
                            [class.bg-secondary-subtle]="!doc.isAvailable" [class.text-secondary]="!doc.isAvailable"
                            [class.border]="true">
                        <i class="bi bi-circle-fill me-1" style="font-size:0.45rem;"></i>{{ doc.isAvailable ? 'Available' : 'Unavailable' }}
                      </span>
                    </div>
                    @if (doc.firstNameBangla || doc.lastNameBangla) {
                      <div class="doctor-name-bn text-muted-2" lang="bn">{{ doc.firstNameBangla }} {{ doc.lastNameBangla }}</div>
                    }
                  </div>
                </div>

                <!-- Designation & Department / User Badges -->
                <div class="doctor-specialty-block mb-2 min-w-0">
                  <div class="doctor-designation fw-medium text-muted-2">
                    {{ doc.designation || doc.specialization || 'Specialist' }}
                  </div>
                  <div class="doctor-badges">
                    <span class="badge doctor-badge bg-primary-subtle text-primary border border-primary-subtle">{{ doc.departmentName }}</span>
                    @if (doc.userName) {
                      <span class="badge doctor-badge bg-info-subtle text-info border border-info-subtle" title="Linked to login user: {{ doc.userName }}">
                        <i class="bi bi-person-check me-1"></i>{{ doc.userName }}
                      </span>
                    } @else {
                      <span class="badge doctor-badge bg-secondary-subtle text-secondary border border-secondary-subtle" title="Non-user / External Consultant">
                        <i class="bi bi-person-dash me-1"></i>Consultant
                      </span>
                    }
                  </div>
                </div>

                <!-- Qualification & Hospital Affiliation -->
                @if (doc.qualification || doc.govtHospitalAffiliation) {
                  <div class="doctor-credentials pt-2 border-top text-muted-2 mt-auto">
                    @if (doc.qualification) {
                      <div class="doctor-detail-item">
                        <i class="bi bi-mortarboard text-primary flex-shrink-0"></i>
                        <span>{{ doc.qualification }}</span>
                      </div>
                    }
                    @if (doc.govtHospitalAffiliation) {
                      <div class="doctor-detail-item">
                        <i class="bi bi-hospital text-info flex-shrink-0"></i>
                        <span>{{ doc.govtHospitalAffiliation }}</span>
                      </div>
                    }
                  </div>
                }

                <!-- Experience, Fees & Contact Phone -->
                <div class="doctor-meta pt-2 border-top d-flex flex-wrap align-items-center justify-content-between gap-2 text-muted-2 mt-2">
                  <div class="d-flex flex-wrap align-items-center gap-3 min-w-0">
                    @if (doc.yearsOfExperience) {
                      <span class="doctor-meta-item">
                        <i class="bi bi-award text-warning"></i><span>{{ doc.yearsOfExperience }} yrs exp</span>
                      </span>
                    }
                    @if (doc.consultationFee !== undefined) {
                      <span class="doctor-meta-item fw-semibold text-success">
                        <i class="bi bi-cash-coin"></i><span>৳{{ doc.consultationFee }}</span>
                      </span>
                    }
                  </div>
                  @if (doc.phoneNumber) {
                    <span class="doctor-meta-item">
                      <i class="bi bi-telephone text-primary"></i><span>{{ doc.phoneNumber }}</span>
                    </span>
                  }
                </div>
              </div>

              <!-- Footer Actions -->
              <div class="card-footer border-0 bg-transparent pt-0 pb-3 px-3 px-sm-4">
                <div class="doctor-actions">
                  <a [routerLink]="['/doctors', doc.doctorId]" class="btn btn-sm btn-outline-info doctor-action-btn">
                    <i class="bi bi-eye me-1"></i><span>Profile & Schedule</span>
                  </a>
                  @if (canBookAppointment()) {
                    <a [routerLink]="['/appointments/new']"
                       [queryParams]="{ doctorId: doc.doctorId, departmentId: doc.departmentId }"
                       class="btn btn-sm btn-gradient doctor-action-btn">
                      <i class="bi bi-calendar2-plus me-1"></i><span>Book Appointment</span>
                    </a>
                  }
                  @if (isAdmin()) {
                    <div class="btn-group btn-group-sm doctor-admin-btns">
                      <button type="button" class="btn btn-outline-primary" (click)="openEdit(doc)" title="Edit Doctor"><i class="bi bi-pencil"></i></button>
                      <button type="button" class="btn btn-outline-danger" (click)="onDelete(doc)" title="Delete Doctor"><i class="bi bi-trash3"></i></button>
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>
        }
      </div>
      <div class="hms-card mt-4">
        <app-pagination [total]="filtered().length" [pageSize]="pageSize" [(page)]="page" />
      </div>
    }

    <!-- Modal -->
    <div class="modal fade" #modalRef tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">{{ editing() ? 'Edit Doctor' : 'Add New Doctor' }}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4">
            <form [formGroup]="form" (ngSubmit)="save()">
              <div class="row g-3">
                <div class="col-md-3">
                  <label class="form-label fw-medium">Doctor Code <span class="text-danger">*</span></label>
                  <input type="text" class="form-control hms-input" formControlName="doctorCode" [class.is-invalid]="inv('doctorCode')">
                  <div class="invalid-feedback">Doctor code is required.</div>
                </div>
                <div class="col-md-3">
                  <label class="form-label fw-medium">First Name <span class="text-danger">*</span></label>
                  <input type="text" class="form-control hms-input" formControlName="firstName" [class.is-invalid]="inv('firstName')">
                  <div class="invalid-feedback">First name is required.</div>
                </div>
                <div class="col-md-3">
                  <label class="form-label fw-medium">Last Name <span class="text-danger">*</span></label>
                  <input type="text" class="form-control hms-input" formControlName="lastName" [class.is-invalid]="inv('lastName')">
                  <div class="invalid-feedback">Last name is required.</div>
                </div>
                <div class="col-md-3">
                  <label class="form-label fw-medium">Gender <span class="text-danger">*</span></label>
                  <select class="form-select hms-input" formControlName="gender" (change)="onGenderChange()">
                    <option [ngValue]="0">Male</option>
                    <option [ngValue]="1">Female</option>
                    <option [ngValue]="2">Other</option>
                  </select>
                </div>

                <div class="col-md-3">
                  <label class="form-label fw-medium">First Name (Bangla)</label>
                  <input type="text" class="form-control hms-input" formControlName="firstNameBangla" placeholder="বাংলা নাম">
                </div>
                <div class="col-md-3">
                  <label class="form-label fw-medium">Last Name (Bangla)</label>
                  <input type="text" class="form-control hms-input" formControlName="lastNameBangla" placeholder="পদবী">
                </div>
                <div class="col-md-3">
                  <label class="form-label fw-medium">Department <span class="text-danger">*</span></label>
                  <select class="form-select hms-input" formControlName="departmentId" [class.is-invalid]="inv('departmentId')">
                    <option [ngValue]="null" disabled>— Select Department —</option>
                    @for (dept of departments(); track dept.departmentId) {
                      <option [ngValue]="dept.departmentId">{{ dept.departmentName }}</option>
                    }
                  </select>
                  <div class="invalid-feedback">Please select a department.</div>
                </div>
                <div class="col-md-3">
                  <label class="form-label fw-medium">BMDC Reg. Number <span class="text-danger">*</span></label>
                  <input type="text" class="form-control hms-input" formControlName="bmdcRegistrationNumber"
                    placeholder="e.g. A-12345" [class.is-invalid]="inv('bmdcRegistrationNumber')">
                  <div class="invalid-feedback">BMDC registration number is required.</div>
                </div>

                <div class="col-md-4">
                  <label class="form-label fw-medium">Designation</label>
                  <input type="text" class="form-control hms-input" formControlName="designation" placeholder="e.g. Professor & Head">
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Qualification</label>
                  <input type="text" class="form-control hms-input" formControlName="qualification" placeholder="e.g. MBBS, FCPS, FRCS">
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Specialization</label>
                  <input type="text" class="form-control hms-input" formControlName="specialization" placeholder="e.g. Clinical Neurology">
                </div>

                <div class="col-md-6">
                  <label class="form-label fw-medium d-flex align-items-center justify-content-between">
                    <span>Linked System User</span>
                    <span class="badge bg-light text-muted border fw-normal">Optional</span>
                  </label>
                  <select class="form-select hms-input" formControlName="userId" (change)="onUserSelected($any($event.target).value)">
                    <option [ngValue]="null">— None (Non-user / Visiting Consultant) —</option>
                    @for (u of availableUsers(); track u.userId) {
                      <option [ngValue]="u.userId">{{ u.userName }} ({{ u.email }})</option>
                    }
                  </select>
                  <div class="form-text small">Select a user with role <code>Doctor</code> to give system login access.</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Hospital Affiliation</label>
                  <input type="text" class="form-control hms-input" formControlName="govtHospitalAffiliation" placeholder="e.g. BSMMU (PG Hospital) / DMCH">
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Phone Number <span class="text-danger">*</span></label>
                  <input type="tel" class="form-control hms-input" formControlName="phoneNumber"
                    placeholder="017XXXXXXXX" [class.is-invalid]="inv('phoneNumber')">
                  <div class="invalid-feedback">Phone number is required.</div>
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Email</label>
                  <input type="email" class="form-control hms-input" formControlName="email" placeholder="doctor@hospital.com">
                </div>

                <div class="col-md-3">
                  <label class="form-label fw-medium">Consultation Fee (৳) <span class="text-danger">*</span></label>
                  <input type="number" class="form-control hms-input" formControlName="consultationFee" min="0" [class.is-invalid]="inv('consultationFee')">
                </div>
                <div class="col-md-3">
                  <label class="form-label fw-medium">Follow-up Fee (৳)</label>
                  <input type="number" class="form-control hms-input" formControlName="followUpFee" min="0">
                </div>
                <div class="col-md-3">
                  <label class="form-label fw-medium">Years Experience</label>
                  <input type="number" class="form-control hms-input" formControlName="yearsOfExperience" min="0">
                </div>
                <div class="col-md-3">
                  <label class="form-label fw-medium">Joining Date <span class="text-danger">*</span></label>
                  <input type="date" class="form-control hms-input" formControlName="joiningDate" [class.is-invalid]="inv('joiningDate')">
                </div>

                <div class="col-md-8">
                  <label class="form-label fw-medium">Profile Image</label>
                  <div class="d-flex align-items-center gap-3 p-2 rounded border" style="background: var(--hms-surface-2, #f8fafc);">
                    <img [src]="previewAvatarUrl()" alt="Doctor Preview"
                         (error)="onImgError($event, form.value.gender)"
                         class="rounded-circle flex-shrink-0 border shadow-sm"
                         style="width:52px;height:52px;object-fit:cover;background:#fff;">
                    <input type="file" #fileInput hidden accept="image/*" (change)="onFileSelected($event)">
                    <div class="d-flex flex-wrap align-items-center gap-2 flex-grow-1 min-w-0">
                      <button type="button" class="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                              (click)="fileInput.click()" [disabled]="uploadingImage()">
                        @if (uploadingImage()) {
                          <span class="spinner-border spinner-border-sm"></span>
                          <span>Uploading...</span>
                        } @else {
                          <i class="bi bi-image"></i>
                          <span>Choose Image</span>
                        }
                      </button>
                      @if (selectedFileName()) {
                        <span class="small text-success text-truncate" style="max-width: 220px;">
                          <i class="bi bi-check-circle-fill me-1"></i>{{ selectedFileName() }}
                        </span>
                      } @else {
                        <small class="text-muted-2">JPG, PNG, WEBP (Max 5 MB)</small>
                      }
                      @if (hasCustomImage()) {
                        <button type="button" class="btn btn-sm btn-outline-secondary ms-auto" (click)="resetAvatar(fileInput)">
                          <i class="bi bi-arrow-counterclockwise me-1"></i>Reset
                        </button>
                      }
                    </div>
                  </div>
                </div>
                <div class="col-md-4 d-flex align-items-center">
                  <div class="form-check form-switch mt-3">
                    <input class="form-check-input" type="checkbox" id="docAvail" formControlName="isAvailable">
                    <label class="form-check-label fw-medium" for="docAvail">Available for Appointments</label>
                  </div>
                </div>

                <div class="col-12">
                  <label class="form-label fw-medium">Biography / Chamber Notes</label>
                  <textarea class="form-control hms-input" formControlName="bio" rows="2"></textarea>
                </div>
              </div>
              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-gradient" [disabled]="saving() || uploadingImage()">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> } Save Doctor
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap');

    :host {
      display: block;
      min-width: 0;
    }
    .min-w-0 {
      min-width: 0;
    }
    .hover-primary:hover {
      color: var(--hms-primary) !important;
    }
    .doctor-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
      gap: 1.25rem;
      width: 100%;
      min-width: 0;
    }
    @media (max-width: 767.98px) {
      .doctor-cards-grid {
        grid-template-columns: minmax(0, 1fr);
        gap: 1rem;
      }
    }
    .doctor-grid-item {
      min-width: 0;
      max-width: 100%;
    }
    .doctor-card {
      transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
      border-radius: 14px;
      min-width: 0;
      width: 100%;
      font-family: 'Inter', 'Noto Sans Bengali', 'Hind Siliguri', system-ui, -apple-system, 'Segoe UI', sans-serif;
      word-wrap: break-word;
    }
    .doctor-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15) !important;
    }
    .doctor-avatar {
      width: 56px;
      height: 56px;
      object-fit: cover;
      background: #f8fafc;
    }
    .doctor-identity {
      min-width: 0;
    }
    .doctor-header {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 0.35rem 0.5rem;
      min-width: 0;
    }
    .doctor-name-en {
      font-family: 'Outfit', 'Noto Sans Bengali', 'Hind Siliguri', 'Inter', sans-serif;
      font-size: 1.02rem;
      font-weight: 700;
      line-height: 1.35;
      min-width: 0;
      max-width: 100%;
      white-space: normal;
      overflow-wrap: break-word;
      word-break: normal;
    }
    :host-context(.lang-bn) .doctor-name-en {
      font-family: 'Noto Sans Bengali', 'Hind Siliguri', 'Outfit', sans-serif;
      line-height: 1.45;
      letter-spacing: 0;
    }
    .doctor-status-badge {
      font-family: 'Inter', 'Noto Sans Bengali', 'Hind Siliguri', sans-serif;
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1.35;
      padding: 0.3rem 0.65rem;
      flex-shrink: 0;
      max-width: 100%;
      white-space: normal;
    }
    .doctor-name-bn {
      font-family: 'Noto Sans Bengali', 'Hind Siliguri', 'Inter', system-ui, sans-serif;
      font-size: 0.9rem;
      font-weight: 500;
      line-height: 1.5;
      margin-top: 0.2rem;
      min-width: 0;
      max-width: 100%;
      white-space: normal;
      overflow-wrap: break-word;
      word-break: normal;
    }
    .doctor-designation {
      font-size: 0.85rem;
      line-height: 1.45;
      white-space: normal;
      overflow-wrap: break-word;
      word-break: normal;
    }
    .doctor-badges {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.375rem;
      margin-top: 0.35rem;
      min-width: 0;
    }
    .doctor-badge {
      font-family: 'Inter', 'Noto Sans Bengali', 'Hind Siliguri', sans-serif;
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1.35;
      padding: 0.3rem 0.6rem;
      max-width: 100%;
      white-space: normal;
      text-align: left;
      overflow-wrap: break-word;
    }
    .doctor-detail-item {
      display: flex;
      align-items: flex-start;
      gap: 0.45rem;
      font-size: 0.84rem;
      line-height: 1.45;
      min-width: 0;
    }
    .doctor-detail-item + .doctor-detail-item {
      margin-top: 0.35rem;
    }
    .doctor-detail-item i {
      margin-top: 0.12rem;
    }
    .doctor-detail-item span {
      min-width: 0;
      flex: 1 1 0%;
      white-space: normal;
      overflow-wrap: break-word;
      word-break: normal;
    }
    .doctor-meta {
      font-size: 0.84rem;
      line-height: 1.45;
      min-width: 0;
    }
    .doctor-meta-item {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      min-width: 0;
      max-width: 100%;
      white-space: normal;
      overflow-wrap: break-word;
    }
    .doctor-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
      min-width: 0;
    }
    .doctor-action-btn {
      flex: 1 1 auto;
      min-width: fit-content;
      max-width: 100%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      white-space: normal;
      font-family: 'Inter', 'Noto Sans Bengali', 'Hind Siliguri', sans-serif;
      font-size: 0.82rem;
      font-weight: 500;
      line-height: 1.35;
      padding: 0.42rem 0.7rem;
    }
    .doctor-admin-btns {
      flex-shrink: 0;
      margin-left: auto;
    }
    .doctor-admin-btns .btn {
      font-size: 0.82rem;
      line-height: 1.35;
      padding: 0.42rem 0.65rem;
    }
  `],
})
export class DoctorList implements OnInit {
  private svc = inject(DoctorsService);
  private deptSvc = inject(DepartmentsService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);
  private fb = inject(FormBuilder);

  @ViewChild('modalRef') modalRef!: ElementRef;

  doctors = signal<Doctor[]>([]);
  departments = signal<Department[]>([]);
  availableUsers = signal<AvailableDoctorUser[]>([]);
  loading = signal(true);
  saving = signal(false);
  uploadingImage = signal(false);
  selectedFileName = signal('');
  localPreviewUrl = signal<string | null>(null);
  search = signal('');
  deptFilter = signal(0);
  availOnly = signal(false);
  page = signal(1);
  pageSize = 9;
  editing = signal<Doctor | null>(null);

  isAdmin = computed(() => this.auth.hasRole('Admin'));
  canBookAppointment = computed(() => this.auth.hasRole('Admin', 'Doctor', 'Receptionist', 'Patient', 'User'));

  filtered = computed(() => {
    const t = this.search().toLowerCase();
    const df = this.deptFilter();
    const ao = this.availOnly();
    return this.doctors().filter(d =>
      (!t || `${d.firstName} ${d.lastName} ${d.firstNameBangla ?? ''} ${d.lastNameBangla ?? ''} ${d.doctorCode ?? ''} ${d.specialization ?? ''} ${d.departmentName ?? ''} ${d.govtHospitalAffiliation ?? ''}`.toLowerCase().includes(t)) &&
      (!df || d.departmentId === df) &&
      (!ao || d.isAvailable)
    );
  });

  resolveImageUrl(url: string | null | undefined, gender?: string | number | null): string {
    return this.svc.resolveImageUrl(url, gender);
  }

  avatarUrl(doc: Doctor): string {
    return this.svc.avatarFor(doc);
  }

  onImgError(event: Event, gender?: string | number | null): void {
    this.svc.onImageError(event, gender);
  }

  previewAvatarUrl(): string {
    if (this.localPreviewUrl()) return this.localPreviewUrl()!;
    const url = this.form.get('profileImageUrl')?.value;
    const g = Number(this.form.get('gender')?.value ?? 0);
    return this.svc.resolveImageUrl(url, g);
  }

  hasCustomImage(): boolean {
    const url = this.form.get('profileImageUrl')?.value ?? '';
    return Boolean(this.localPreviewUrl() || (url && !url.includes('doctor-male-nolook.svg') && !url.includes('doctor-female-nolook.svg')));
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.toast.error('Please select a valid image file.');
      input.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.toast.error('Profile image size cannot exceed 5 MB.');
      input.value = '';
      return;
    }

    this.selectedFileName.set(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      this.localPreviewUrl.set(reader.result as string);
    };
    reader.readAsDataURL(file);

    const editingDoc = this.editing();
    const entityId = editingDoc?.doctorId ?? 0;

    this.uploadingImage.set(true);
    this.svc.uploadProfileImage(file, entityId).subscribe({
      next: (res) => {
        this.uploadingImage.set(false);
        if (res?.url) {
          this.form.patchValue({ profileImageUrl: res.url });
          this.localPreviewUrl.set(null);
          if (entityId > 0) {
            this.editing.update((d) => (d ? { ...d, profileImageUrl: res.url! } : d));
            this.doctors.update((list) =>
              list.map((d) => (d.doctorId === entityId ? { ...d, profileImageUrl: res.url! } : d)),
            );
          }
        }
        this.toast.success(entityId > 0 ? 'Profile image uploaded and updated.' : 'Profile image uploaded.');
      },
      error: (err) => {
        this.uploadingImage.set(false);
        this.toast.apiError(err);
      },
    });
    input.value = '';
  }

  resetAvatar(fileInput?: HTMLInputElement) {
    if (fileInput) fileInput.value = '';
    this.selectedFileName.set('');
    this.localPreviewUrl.set(null);
    const g = Number(this.form.get('gender')?.value ?? 0);
    this.form.patchValue({
      profileImageUrl: getDoctorFallbackAvatar(g),
    });
  }

  form = this.fb.group({
    userId: [null as number | null],
    doctorCode: ['', Validators.required],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    firstNameBangla: [''],
    lastNameBangla: [''],
    gender: [0, Validators.required],
    departmentId: [null as number | null, Validators.required],
    bmdcRegistrationNumber: ['', Validators.required],
    designation: [''],
    qualification: [''],
    specialization: [''],
    govtHospitalAffiliation: [''],
    yearsOfExperience: [10 as number | null],
    consultationFee: [1000 as number | null, [Validators.required, Validators.min(0)]],
    followUpFee: [500 as number | null],
    phoneNumber: ['', Validators.required],
    email: [''],
    joiningDate: ['', Validators.required],
    bio: [''],
    profileImageUrl: ['/images/doctor-male-nolook.svg'],
    isAvailable: [true],
  });

  ngOnInit() {
    this.load();
    this.deptSvc.getAll().subscribe({ next: d => this.departments.set(d ?? []), error: () => {} });
  }

  load() {
    this.loading.set(true);
    this.svc.getAll().subscribe({
      next: (d) => { this.doctors.set(d ?? []); this.loading.set(false); },
      error: (e) => { this.toast.apiError(e); this.loading.set(false); },
    });
  }

  onSearch(v: string) { this.search.set(v); this.page.set(1); }
  inv(c: string) { const f = this.form.get(c); return f?.invalid && (f.touched || f.dirty); }

  onGenderChange() {
    const g = Number(this.form.get('gender')?.value ?? 0);
    const currUrl = this.form.get('profileImageUrl')?.value ?? '';
    if (!currUrl || currUrl.includes('doctor-male-nolook.svg') || currUrl.includes('doctor-female-nolook.svg')) {
      this.form.patchValue({
        profileImageUrl: g === 1 ? '/images/doctor-female-nolook.svg' : '/images/doctor-male-nolook.svg',
      });
    }
  }

  private parseGender(g: string | number | undefined): number {
    if (g === 1 || g === '1' || g === 'Female') return 1;
    if (g === 2 || g === '2' || g === 'Other') return 2;
    return 0;
  }

  onUserSelected(userId: any) {
    const uid = userId ? Number(userId) : null;
    if (!uid) return;
    const target = this.availableUsers().find((u) => u.userId === uid);
    if (target) {
      if (!this.form.get('email')?.value && target.email) {
        this.form.patchValue({ email: target.email });
      }
      if (!this.form.get('phoneNumber')?.value && target.phoneNumber) {
        this.form.patchValue({ phoneNumber: target.phoneNumber });
      }
    }
  }

  openCreate() {
    this.editing.set(null);
    this.selectedFileName.set('');
    this.localPreviewUrl.set(null);
    this.svc.getAvailableUsers().subscribe({
      next: (users) => this.availableUsers.set(users ?? []),
      error: () => this.availableUsers.set([]),
    });
    const today = new Date().toISOString().split('T')[0];
    const defaultDept = this.departments()[0]?.departmentId ?? null;
    this.form.reset({
      userId: null,
      doctorCode: 'DOC-' + Math.floor(1000 + Math.random() * 9000),
      firstName: '',
      lastName: '',
      firstNameBangla: '',
      lastNameBangla: '',
      gender: 0,
      departmentId: defaultDept,
      bmdcRegistrationNumber: 'A-' + Math.floor(10000 + Math.random() * 90000),
      designation: 'Professor & Senior Consultant',
      qualification: 'MBBS, FCPS, MD',
      specialization: '',
      govtHospitalAffiliation: '',
      yearsOfExperience: 10,
      consultationFee: 1000,
      followUpFee: 500,
      phoneNumber: '',
      email: '',
      joiningDate: today,
      bio: '',
      profileImageUrl: '/images/doctor-male-nolook.svg',
      isAvailable: true,
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).show();
  }

  openEdit(d: Doctor) {
    this.editing.set(d);
    this.selectedFileName.set('');
    this.localPreviewUrl.set(null);
    this.svc.getAvailableUsers(d.doctorId).subscribe({
      next: (users) => {
        const list = [...(users ?? [])];
        if (d.userId && d.userName && !list.some((u) => u.userId === d.userId)) {
          list.unshift({
            userId: d.userId,
            userName: d.userName,
            email: d.userEmail ?? '',
            phoneNumber: d.phoneNumber,
          });
        }
        this.availableUsers.set(list);
      },
      error: () => this.availableUsers.set([]),
    });
    const g = this.parseGender(d.gender);
    this.form.patchValue({
      userId: d.userId ?? null,
      doctorCode: d.doctorCode,
      firstName: d.firstName,
      lastName: d.lastName,
      firstNameBangla: d.firstNameBangla ?? '',
      lastNameBangla: d.lastNameBangla ?? '',
      gender: g,
      departmentId: d.departmentId ?? null,
      bmdcRegistrationNumber: d.bmdcRegistrationNumber,
      designation: d.designation ?? '',
      qualification: d.qualification ?? '',
      specialization: d.specialization ?? '',
      govtHospitalAffiliation: d.govtHospitalAffiliation ?? '',
      yearsOfExperience: d.yearsOfExperience ?? null,
      consultationFee: d.consultationFee ?? 1000,
      followUpFee: d.followUpFee ?? null,
      phoneNumber: d.phoneNumber ?? '',
      email: d.email ?? '',
      joiningDate: d.joiningDate?.split('T')[0] ?? new Date().toISOString().split('T')[0],
      bio: d.bio ?? '',
      profileImageUrl: d.profileImageUrl || (g === 1 ? '/images/doctor-female-nolook.svg' : '/images/doctor-male-nolook.svg'),
      isAvailable: d.isAvailable ?? true,
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).show();
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const payload = {
      userId: v.userId ? Number(v.userId) : null,
      doctorCode: v.doctorCode!,
      firstName: v.firstName!,
      lastName: v.lastName!,
      firstNameBangla: v.firstNameBangla || null,
      lastNameBangla: v.lastNameBangla || null,
      gender: Number(v.gender),
      departmentId: Number(v.departmentId),
      bmdcRegistrationNumber: v.bmdcRegistrationNumber!,
      designation: v.designation || null,
      qualification: v.qualification || null,
      specialization: v.specialization || null,
      govtHospitalAffiliation: v.govtHospitalAffiliation || null,
      yearsOfExperience: v.yearsOfExperience !== null ? Number(v.yearsOfExperience) : null,
      consultationFee: Number(v.consultationFee ?? 0),
      followUpFee: v.followUpFee !== null ? Number(v.followUpFee) : null,
      phoneNumber: v.phoneNumber!,
      email: v.email || null,
      joiningDate: v.joiningDate || new Date().toISOString().split('T')[0],
      bio: v.bio || null,
      profileImageUrl: v.profileImageUrl || (Number(v.gender) === 1 ? '/images/doctor-female-nolook.svg' : '/images/doctor-male-nolook.svg'),
      isAvailable: v.isAvailable ?? true,
    };
    const op = this.editing()
      ? this.svc.update(this.editing()!.doctorId, payload)
      : this.svc.create(payload);
    op.subscribe({
      next: () => {
        this.toast.success(this.editing() ? 'Doctor updated.' : 'Doctor created.');
        this.saving.set(false);
        (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).hide();
        this.load();
      },
      error: (e) => { this.toast.apiError(e); this.saving.set(false); },
    });
  }

  onDelete(d: Doctor) {
    this.confirm.delete(`Delete ${d.firstName} ${d.lastName}?`).then(ok => {
      if (!ok) return;
      this.svc.delete(d.doctorId).subscribe({
        next: () => { this.toast.success('Doctor deleted.'); this.load(); },
        error: (e) => this.toast.apiError(e),
      });
    });
  }
}
