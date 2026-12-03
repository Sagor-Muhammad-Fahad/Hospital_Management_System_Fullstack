import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormArray, FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  MedicalRecordsService,
  MedicalRecord,
  Diagnosis,
  Prescription,
  PrescriptionItem,
  CreateDiagnosisDto,
  CreatePrescriptionDto,
  CreatePrescriptionItemDto,
  PatientLookup,
  DoctorLookup,
} from '../medical-records.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header';
import { LoaderComponent } from '../../../shared/components/loader/loader';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state';
import { ModalComponent } from '../../../shared/components/modal/modal';

@Component({
  selector: 'app-medical-record-detail',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    PageHeaderComponent,
    LoaderComponent,
    EmptyStateComponent,
    ModalComponent,
  ],
  template: `
    @if (loading()) {
      <app-loader />
    } @else if (!record()) {
      <app-empty-state
        icon="bi-file-earmark-x"
        title="Medical Record Not Found"
        text="The requested medical record could not be found or has been removed."
      >
        <a routerLink="/medical-records" class="btn btn-primary btn-sm mt-3">
          <i class="bi bi-arrow-left me-1"></i> Back to Medical Records
        </a>
      </app-empty-state>
    } @else {
      <!-- Top Action Bar -->
      <app-page-header
        [title]="'Medical Record #' + record()!.recordId"
        [subtitle]="'Visit on ' + (record()!.visitDate | date: 'dd MMMM yyyy, hh:mm a')"
        icon="bi-file-earmark-medical"
      >
        <div class="d-flex align-items-center gap-2 flex-wrap">
          <a routerLink="/medical-records" class="btn btn-outline-secondary btn-sm">
            <i class="bi bi-arrow-left me-1"></i> Back
          </a>
          @if (canEdit()) {
            <button class="btn btn-outline-primary btn-sm" (click)="openDiagnosisModal()">
              <i class="bi bi-clipboard-plus me-1"></i> Add Diagnosis
            </button>
            <button class="btn btn-gradient btn-sm" (click)="openPrescriptionModal()">
              <i class="bi bi-capsule me-1"></i> Add Prescription
            </button>
          }
          <button class="btn btn-outline-dark btn-sm" (click)="printRecord()">
            <i class="bi bi-printer me-1"></i> Print
          </button>
        </div>
      </app-page-header>

      <!-- Patient & Doctor Summary Banner -->
      <div class="card hms-card mb-4 border-0 shadow-sm print-section">
        <div class="card-body p-4">
          <div class="row g-4 align-items-center">
            <!-- Patient Column -->
            <div class="col-md-6 border-end-md">
              <div class="d-flex align-items-center gap-3">
                <div class="avatar-lg rounded-circle d-flex align-items-center justify-content-center bg-primary-subtle text-primary fw-bold" style="width: 58px; height: 58px; font-size: 1.4rem;">
                  <i class="bi bi-person"></i>
                </div>
                <div>
                  <div class="small text-muted text-uppercase fw-semibold">Patient Information</div>
                  <h4 class="fw-bold mb-1 text-dark">
                    {{ getPatientDisplayName() }}
                  </h4>
                  <div class="d-flex flex-wrap gap-2 text-muted small">
                    @if (record()!.patientCode || record()!.patient?.patientCode) {
                      <span class="badge bg-light text-dark border">
                        <i class="bi bi-upc-scan me-1"></i>{{ record()!.patientCode || record()!.patient?.patientCode }}
                      </span>
                    }
                    @if (record()!.patient?.gender !== undefined) {
                      <span class="badge bg-light text-dark border">
                        <i class="bi bi-gender-ambiguous me-1"></i>{{ getGenderText(record()!.patient?.gender) }}
                      </span>
                    }
                    @if (record()!.patient?.bloodGroup) {
                      <span class="badge bg-danger-subtle text-danger border border-danger-subtle">
                        <i class="bi bi-droplet-fill me-1"></i>{{ record()!.patient?.bloodGroup }}
                      </span>
                    }
                    @if (record()!.patient?.phoneNumber) {
                      <span><i class="bi bi-telephone me-1"></i>{{ record()!.patient?.phoneNumber }}</span>
                    }
                  </div>
                </div>
              </div>
            </div>

            <!-- Doctor Column -->
            <div class="col-md-6">
              <div class="d-flex align-items-center gap-3">
                <div class="avatar-lg rounded-circle d-flex align-items-center justify-content-center bg-info-subtle text-info fw-bold" style="width: 58px; height: 58px; font-size: 1.4rem;">
                  <i class="bi bi-person-badge"></i>
                </div>
                <div>
                  <div class="small text-muted text-uppercase fw-semibold">Attending Physician</div>
                  <h4 class="fw-bold mb-1 text-dark">
                    {{ getDoctorDisplayName() }}
                  </h4>
                  <div class="d-flex flex-wrap gap-2 text-muted small">
                    @if (record()!.specialization || record()!.doctor?.specialization) {
                      <span class="badge bg-light text-dark border">
                        <i class="bi bi-award me-1"></i>{{ record()!.specialization || record()!.doctor?.specialization }}
                      </span>
                    }
                    @if (record()!.doctor?.departmentName) {
                      <span class="badge bg-light text-dark border">
                        <i class="bi bi-building me-1"></i>{{ record()!.doctor?.departmentName }}
                      </span>
                    }
                    @if (record()!.doctorCode || record()!.doctor?.doctorCode) {
                      <span>Code: {{ record()!.doctorCode || record()!.doctor?.doctorCode }}</span>
                    }
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Vitals Dashboard Cards -->
      <div class="mb-4">
        <h5 class="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
          <i class="bi bi-heart-pulse text-danger"></i> Vital Signs & Physical Examination
        </h5>
        <div class="row g-3">
          <!-- Blood Pressure -->
          <div class="col-xl-2 col-md-4 col-6">
            <div class="card hms-card vital-card border-0 p-3 h-100">
              <div class="text-muted small fw-medium mb-1">Blood Pressure</div>
              <div class="fw-bold fs-4 text-dark mb-1">
                {{ record()!.bloodPressure || '--' }}
              </div>
              <small class="text-muted">mmHg</small>
            </div>
          </div>

          <!-- Pulse Rate -->
          <div class="col-xl-2 col-md-4 col-6">
            <div class="card hms-card vital-card border-0 p-3 h-100">
              <div class="text-muted small fw-medium mb-1">Pulse Rate</div>
              <div class="fw-bold fs-4 text-dark mb-1">
                {{ record()!.pulseRate || '--' }}
              </div>
              <small class="text-muted">beats / min</small>
            </div>
          </div>

          <!-- Temperature -->
          <div class="col-xl-2 col-md-4 col-6">
            <div class="card hms-card vital-card border-0 p-3 h-100">
              <div class="text-muted small fw-medium mb-1">Body Temp</div>
              <div class="fw-bold fs-4 text-dark mb-1">
                {{ record()!.temperatureCelsius ? record()!.temperatureCelsius + '°C' : '--' }}
              </div>
              <small class="text-muted">
                {{ record()!.temperatureCelsius ? getFahrenheit(record()!.temperatureCelsius!) + '°F' : 'Normal' }}
              </small>
            </div>
          </div>

          <!-- SpO2 -->
          <div class="col-xl-2 col-md-4 col-6">
            <div class="card hms-card vital-card border-0 p-3 h-100">
              <div class="text-muted small fw-medium mb-1">Oxygen (SpO2)</div>
              <div class="fw-bold fs-4 mb-1" [class.text-danger]="record()!.spO2 && record()!.spO2! < 95" [class.text-success]="record()!.spO2 && record()!.spO2! >= 95">
                {{ record()!.spO2 ? record()!.spO2 + '%' : '--' }}
              </div>
              <small class="text-muted">Room Air</small>
            </div>
          </div>

          <!-- Respiratory Rate -->
          <div class="col-xl-2 col-md-4 col-6">
            <div class="card hms-card vital-card border-0 p-3 h-100">
              <div class="text-muted small fw-medium mb-1">Resp. Rate</div>
              <div class="fw-bold fs-4 text-dark mb-1">
                {{ record()!.respiratoryRate || '--' }}
              </div>
              <small class="text-muted">breaths / min</small>
            </div>
          </div>

          <!-- Height / Weight / BMI -->
          <div class="col-xl-2 col-md-4 col-6">
            <div class="card hms-card vital-card border-0 p-3 h-100">
              <div class="text-muted small fw-medium mb-1">BMI & Body</div>
              <div class="fw-bold fs-5 text-dark mb-1">
                @if (computedBmi(); as bmi) {
                  <span class="badge" [class]="getBmiBadgeClass(bmi)">{{ bmi }}</span>
                } @else {
                  <span class="text-muted">--</span>
                }
              </div>
              <small class="text-muted">
                {{ record()!.heightCm ? record()!.heightCm + 'cm' : '-' }} · {{ record()!.weightKg ? record()!.weightKg + 'kg' : '-' }}
              </small>
            </div>
          </div>
        </div>
      </div>

      <!-- Clinical Information & Notes -->
      <div class="row g-4 mb-4">
        <div class="col-lg-7">
          <div class="card hms-card h-100 shadow-sm border-0">
            <div class="card-header bg-white border-bottom py-3">
              <h5 class="fw-bold mb-0 text-dark">
                <i class="bi bi-chat-square-text text-primary me-2"></i>Clinical Presentation
              </h5>
            </div>
            <div class="card-body">
              <!-- Chief Complaint -->
              <div class="mb-4">
                <label class="text-muted small fw-semibold text-uppercase d-block mb-1">Chief Complaint</label>
                <div class="p-3 bg-light rounded-3 fw-medium text-dark border-start border-4 border-primary">
                  {{ record()!.chiefComplaint }}
                </div>
              </div>

              <!-- History of Present Illness -->
              @if (record()!.historyOfPresentIllness) {
                <div class="mb-4">
                  <label class="text-muted small fw-semibold text-uppercase d-block mb-1">History of Present Illness</label>
                  <p class="text-dark mb-0 whitespace-pre-wrap">{{ record()!.historyOfPresentIllness }}</p>
                </div>
              }

              <!-- Clinical Notes -->
              @if (record()!.clinicalNotes) {
                <div class="mb-2">
                  <label class="text-muted small fw-semibold text-uppercase d-block mb-1">Doctor's Clinical Notes</label>
                  <div class="p-3 bg-light rounded-3 text-dark whitespace-pre-wrap">
                    {{ record()!.clinicalNotes }}
                  </div>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Follow-up & Quick Meta -->
        <div class="col-lg-5">
          <div class="card hms-card h-100 shadow-sm border-0">
            <div class="card-header bg-white border-bottom py-3">
              <h5 class="fw-bold mb-0 text-dark">
                <i class="bi bi-calendar2-week text-warning me-2"></i>Follow-Up & Timeline
              </h5>
            </div>
            <div class="card-body">
              <div class="d-flex align-items-center gap-3 mb-4 p-3 rounded-3" [class.bg-warning-subtle]="record()!.followUpDate" [class.bg-light]="!record()!.followUpDate">
                <div class="fs-2 text-warning">
                  <i class="bi bi-calendar2-check"></i>
                </div>
                <div>
                  <div class="small text-muted fw-semibold">Next Scheduled Follow-Up</div>
                  @if (record()!.followUpDate) {
                    <div class="fw-bold fs-5 text-dark">
                      {{ record()!.followUpDate | date: 'EEEE, dd MMMM yyyy' }}
                    </div>
                  } @else {
                    <div class="text-muted">No follow-up scheduled</div>
                  }
                </div>
              </div>

              <ul class="list-group list-group-flush small">
                <li class="list-group-item d-flex justify-content-between px-0 py-2">
                  <span class="text-muted">Visit Created</span>
                  <span class="fw-medium">{{ record()!.createdAt | date: 'dd MMM yyyy, hh:mm a' }}</span>
                </li>
                @if (record()!.appointmentId) {
                  <li class="list-group-item d-flex justify-content-between px-0 py-2">
                    <span class="text-muted">Appointment Link</span>
                    <span class="badge bg-light text-primary border">#APT-{{ record()!.appointmentId }}</span>
                  </li>
                }
                <li class="list-group-item d-flex justify-content-between px-0 py-2">
                  <span class="text-muted">Diagnoses Count</span>
                  <span class="fw-bold">{{ diagnoses().length }}</span>
                </li>
                <li class="list-group-item d-flex justify-content-between px-0 py-2">
                  <span class="text-muted">Prescriptions Issued</span>
                  <span class="fw-bold">{{ prescriptions().length }}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <!-- Diagnoses Section -->
      <div class="card hms-card mb-4 shadow-sm border-0">
        <div class="card-header bg-white border-bottom py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h5 class="fw-bold mb-0 text-dark d-flex align-items-center gap-2">
            <i class="bi bi-clipboard-pulse text-success"></i> Diagnoses ({{ diagnoses().length }})
          </h5>
          @if (canEdit()) {
            <button class="btn btn-outline-success btn-sm" (click)="openDiagnosisModal()">
              <i class="bi bi-plus-circle me-1"></i> Add Diagnosis
            </button>
          }
        </div>
        <div class="card-body p-0">
          @if (diagnoses().length === 0) {
            <div class="text-center py-4 text-muted">
              <i class="bi bi-clipboard-x fs-2 d-block mb-1"></i>
              No diagnoses recorded for this visit.
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                  <tr class="text-uppercase small text-muted">
                    <th class="ps-3">Diagnosis</th>
                    <th>ICD-10 Code</th>
                    <th>Type</th>
                    <th>Notes</th>
                    <th class="pe-3">Diagnosed Date</th>
                  </tr>
                </thead>
                <tbody>
                  @for (dx of diagnoses(); track dx.diagnosisId || $index) {
                    <tr>
                      <td class="ps-3 fw-semibold text-dark">{{ dx.diagnosisName }}</td>
                      <td>
                        @if (dx.icd10Code) {
                          <span class="badge bg-light text-dark border font-monospace">{{ dx.icd10Code }}</span>
                        } @else {
                          <span class="text-muted">--</span>
                        }
                      </td>
                      <td>
                        <span class="badge" [class]="getDiagnosisTypeClass(dx.diagnosisType)">
                          {{ getDiagnosisTypeName(dx.diagnosisType) }}
                        </span>
                      </td>
                      <td class="text-muted small">{{ dx.notes || 'No notes' }}</td>
                      <td class="pe-3 small text-muted">{{ dx.diagnosedAt | date: 'dd MMM yyyy, hh:mm a' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </div>

      <!-- Prescriptions Section -->
      <div class="card hms-card mb-4 shadow-sm border-0">
        <div class="card-header bg-white border-bottom py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h5 class="fw-bold mb-0 text-dark d-flex align-items-center gap-2">
            <i class="bi bi-capsule text-primary"></i> Prescriptions & Medication ({{ prescriptions().length }})
          </h5>
          @if (canEdit()) {
            <button class="btn btn-gradient btn-sm" (click)="openPrescriptionModal()">
              <i class="bi bi-plus-circle me-1"></i> New Prescription
            </button>
          }
        </div>
        <div class="card-body">
          @if (prescriptions().length === 0) {
            <div class="text-center py-4 text-muted">
              <i class="bi bi-capsule fs-2 d-block mb-1"></i>
              No prescriptions created for this record.
            </div>
          } @else {
            <div class="d-flex flex-column gap-4">
              @for (rx of prescriptions(); track rx.prescriptionId) {
                <div class="border rounded-3 p-3 bg-light-subtle">
                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
                    <div class="d-flex align-items-center gap-2">
                      <span class="badge bg-primary fs-6">{{ rx.prescriptionCode }}</span>
                      <span class="text-muted small">
                        Prescribed: {{ rx.prescriptionDate | date: 'dd MMM yyyy' }}
                      </span>
                    </div>

                    <div class="d-flex align-items-center gap-2">
                      @if (rx.isDispensed) {
                        <span class="badge badge-soft-success">
                          <i class="bi bi-check-circle-fill me-1"></i> Dispensed
                        </span>
                      } @else {
                        <span class="badge badge-soft-warning">
                          <i class="bi bi-clock-history me-1"></i> Pending Dispense
                        </span>
                        @if (canDispense()) {
                          <button
                            class="btn btn-sm btn-success"
                            (click)="dispensePrescription(rx.prescriptionId)"
                            [disabled]="isDispensing()"
                          >
                            <i class="bi bi-check2 me-1"></i> Mark Dispensed
                          </button>
                        }
                      }
                    </div>
                  </div>

                  @if (rx.adviceNotes) {
                    <div class="mb-3 p-2 bg-white rounded border small">
                      <strong class="text-muted d-block">Doctor's Advice:</strong>
                      {{ rx.adviceNotes }}
                    </div>
                  }

                  <!-- Medication Items Table -->
                  @if (rx.items && rx.items.length > 0) {
                    <div class="table-responsive bg-white rounded border">
                      <table class="table table-sm align-middle mb-0">
                        <thead class="table-light small text-uppercase">
                          <tr>
                            <th class="ps-3">Medicine</th>
                            <th>Dosage</th>
                            <th>Frequency</th>
                            <th>Duration</th>
                            <th>Qty</th>
                            <th>Route</th>
                            <th class="pe-3">Instructions</th>
                          </tr>
                        </thead>
                        <tbody>
                          @for (item of rx.items; track item.prescriptionItemId || $index) {
                            <tr class="small">
                              <td class="ps-3 fw-semibold">
                                {{ item.medicineName || 'Medicine #' + item.medicineId }}
                                @if (item.strength) {
                                  <span class="text-muted fw-normal">({{ item.strength }})</span>
                                }
                              </td>
                              <td>{{ item.dosageInstruction || '--' }}</td>
                              <td><span class="badge bg-light text-dark border">{{ item.frequency || '--' }}</span></td>
                              <td>{{ item.duration || '--' }}</td>
                              <td>{{ item.quantity || '--' }}</td>
                              <td>{{ item.route || 'Oral' }}</td>
                              <td class="pe-3 text-muted">{{ item.instructions || 'As advised' }}</td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  } @else {
                    <div class="text-muted small fst-italic">No items listed.</div>
                  }
                </div>
              }
            </div>
          }
        </div>
      </div>
    }

    <!-- Add Diagnosis Modal -->
    <app-modal
      [open]="showDiagnosisModal()"
      title="Add Diagnosis"
      icon="bi-clipboard-plus"
      size="md"
      (closed)="showDiagnosisModal.set(false)"
    >
      <form [formGroup]="diagnosisForm" (ngSubmit)="saveDiagnosis()">
        <div class="row g-3">
          <div class="col-12">
            <label class="form-label small fw-medium">Diagnosis Name <span class="text-danger">*</span></label>
            <input type="text" class="form-control" placeholder="e.g. Type 2 Diabetes Mellitus" formControlName="diagnosisName" />
          </div>

          <div class="col-md-6">
            <label class="form-label small fw-medium">ICD-10 Code</label>
            <input type="text" class="form-control" placeholder="e.g. E11.9" formControlName="icd10Code" />
          </div>

          <div class="col-md-6">
            <label class="form-label small fw-medium">Type</label>
            <select class="form-select" formControlName="diagnosisType">
              <option value="Confirmed">Confirmed</option>
              <option value="Provisional">Provisional</option>
              <option value="Primary">Primary</option>
              <option value="Secondary">Secondary</option>
            </select>
          </div>

          <div class="col-12">
            <label class="form-label small fw-medium">Notes</label>
            <textarea class="form-control" rows="2" placeholder="Clinical notes, diagnostic criteria..." formControlName="notes"></textarea>
          </div>
        </div>

        <div modal-footer>
          <button type="button" class="btn btn-outline-secondary" (click)="showDiagnosisModal.set(false)">Cancel</button>
          <button type="submit" class="btn btn-primary" [disabled]="diagnosisForm.invalid || isSaving()">
            @if (isSaving()) {
              <span class="spinner-border spinner-border-sm me-1"></span>
              Saving...
            } @else {
              <i class="bi bi-save me-1"></i> Save Diagnosis
            }
          </button>
        </div>
      </form>
    </app-modal>

    <!-- Add Prescription Modal -->
    <app-modal
      [open]="showPrescriptionModal()"
      title="Create Prescription"
      icon="bi-capsule"
      size="lg"
      (closed)="showPrescriptionModal.set(false)"
    >
      <form [formGroup]="prescriptionForm" (ngSubmit)="savePrescription()">
        <div class="row g-3 mb-3">
          <div class="col-md-6">
            <label class="form-label small fw-medium">Prescription Code <span class="text-danger">*</span></label>
            <input type="text" class="form-control" formControlName="prescriptionCode" />
          </div>

          <div class="col-md-6">
            <label class="form-label small fw-medium">Follow-Up Date</label>
            <input type="date" class="form-control" formControlName="followUpDate" />
          </div>

          <div class="col-12">
            <label class="form-label small fw-medium">Doctor's Advice & Instructions</label>
            <textarea class="form-control" rows="2" placeholder="General dietary, rest or exercise advice..." formControlName="adviceNotes"></textarea>
          </div>
        </div>

        <!-- Medicine items form array -->
        <div class="border-top pt-3">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h6 class="fw-bold mb-0 text-primary"><i class="bi bi-list-check me-1"></i> Prescribed Medicines</h6>
            <button type="button" class="btn btn-sm btn-outline-primary" (click)="addMedicineRow()">
              <i class="bi bi-plus-lg me-1"></i> Add Medicine
            </button>
          </div>

          <div formArrayName="items" class="d-flex flex-column gap-3">
            @for (row of prescriptionItems.controls; track $index) {
              <div [formGroupName]="$index" class="p-3 bg-light rounded-3 border position-relative">
                <div class="row g-2 align-items-end">
                  <div class="col-md-4">
                    <label class="form-label small">Medicine <span class="text-danger">*</span></label>
                    <select class="form-select form-select-sm" formControlName="medicineId">
                      <option [ngValue]="null" disabled>Select Medicine</option>
                      @for (med of medicines(); track med.medicineId) {
                        <option [ngValue]="med.medicineId">
                          {{ med.medicineName }} ({{ med.strength || med.genericName || 'Standard' }})
                        </option>
                      }
                    </select>
                  </div>

                  <div class="col-md-2 col-6">
                    <label class="form-label small">Dosage</label>
                    <input type="text" class="form-control form-control-sm" placeholder="1 tablet" formControlName="dosageInstruction" />
                  </div>

                  <div class="col-md-2 col-6">
                    <label class="form-label small">Frequency</label>
                    <input type="text" class="form-control form-control-sm" placeholder="1+0+1" formControlName="frequency" />
                  </div>

                  <div class="col-md-2 col-6">
                    <label class="form-label small">Duration</label>
                    <input type="text" class="form-control form-control-sm" placeholder="7 days" formControlName="duration" />
                  </div>

                  <div class="col-md-1 col-4">
                    <label class="form-label small">Qty</label>
                    <input type="number" class="form-control form-control-sm" placeholder="14" formControlName="quantity" />
                  </div>

                  <div class="col-md-1 col-2 text-end">
                    <button
                      type="button"
                      class="btn btn-outline-danger btn-sm"
                      (click)="removeMedicineRow($index)"
                      [disabled]="prescriptionItems.length === 1"
                      title="Remove row"
                    >
                      <i class="bi bi-trash3"></i>
                    </button>
                  </div>

                  <div class="col-md-4">
                    <label class="form-label small">Route</label>
                    <select class="form-select form-select-sm" formControlName="route">
                      <option value="Oral">Oral</option>
                      <option value="Intravenous (IV)">Intravenous (IV)</option>
                      <option value="Intramuscular (IM)">Intramuscular (IM)</option>
                      <option value="Topical">Topical</option>
                      <option value="Sublingual">Sublingual</option>
                      <option value="Inhalation">Inhalation</option>
                      <option value="Ophthalmic">Ophthalmic</option>
                    </select>
                  </div>

                  <div class="col-md-8">
                    <label class="form-label small">Instructions</label>
                    <input type="text" class="form-control form-control-sm" placeholder="After meals, with warm water..." formControlName="instructions" />
                  </div>
                </div>
              </div>
            }
          </div>
        </div>

        <div modal-footer>
          <button type="button" class="btn btn-outline-secondary" (click)="showPrescriptionModal.set(false)">Cancel</button>
          <button type="submit" class="btn btn-gradient" [disabled]="prescriptionForm.invalid || isSaving()">
            @if (isSaving()) {
              <span class="spinner-border spinner-border-sm me-1"></span>
              Saving...
            } @else {
              <i class="bi bi-check2-circle me-1"></i> Save Prescription
            }
          </button>
        </div>
      </form>
    </app-modal>
  `,
  styles: [`
    .vital-card {
      border-radius: 14px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.03);
      transition: transform .2s ease;
    }
    .vital-card:hover {
      transform: translateY(-2px);
    }
    .whitespace-pre-wrap {
      white-space: pre-wrap;
    }
    @media print {
      .page-actions, app-page-header button, .btn {
        display: none !important;
      }
    }
  `],
})
export class MedicalRecordDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private service = inject(MedicalRecordsService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  readonly recordId = signal<number>(0);
  readonly record = signal<MedicalRecord | null>(null);
  readonly diagnoses = signal<Diagnosis[]>([]);
  readonly prescriptions = signal<Prescription[]>([]);
  readonly medicines = signal<any[]>([]);

  readonly loading = signal(false);
  readonly isSaving = signal(false);
  readonly isDispensing = signal(false);

  readonly showDiagnosisModal = signal(false);
  readonly showPrescriptionModal = signal(false);

  readonly canEdit = computed(() => this.auth.hasRole('Admin', 'Doctor'));
  readonly canDispense = computed(() => this.auth.hasRole('Admin', 'Pharmacist'));

  diagnosisForm = this.fb.group({
    diagnosisName: ['', Validators.required],
    icd10Code: [''],
    diagnosisType: ['Confirmed'],
    notes: [''],
  });

  prescriptionForm = this.fb.group({
    prescriptionCode: ['', Validators.required],
    adviceNotes: [''],
    followUpDate: [''],
    items: this.fb.array([]),
  });

  get prescriptionItems(): FormArray {
    return this.prescriptionForm.get('items') as FormArray;
  }

  readonly computedBmi = computed(() => {
    const r = this.record();
    if (!r) return null;
    if (r.bmi) return Number(r.bmi);
    if (r.heightCm && r.weightKg && r.heightCm > 0) {
      const hm = r.heightCm / 100;
      return Number((r.weightKg / (hm * hm)).toFixed(1));
    }
    return null;
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const id = idParam ? parseInt(idParam, 10) : 0;
    if (id > 0) {
      this.recordId.set(id);
      this.loadRecord(id);
    }

    if (this.canEdit()) {
      this.service.getMedicines().subscribe({
        next: (meds) => this.medicines.set(meds || []),
      });
    }
  }

  getPatientDisplayName(): string {
    const r = this.record();
    if (!r) return '';
    const raw = r.patientName || (r.patient?.firstName ? `${r.patient.firstName} ${r.patient.lastName || ''}` : '') || `Patient #${r.patientId}`;
    return raw.replace(/\s*-\s*$/, '').trim();
  }

  getDoctorDisplayName(): string {
    const r = this.record();
    if (!r) return '';
    const raw = (r.doctorName || (r.doctor?.firstName ? `${r.doctor.firstName} ${r.doctor.lastName || ''}` : '') || `Doctor #${r.doctorId}`).replace(/\s*-\s*$/, '').trim();
    return /^(dr\.|prof\.|assoc\.|asst\.)/i.test(raw) ? raw : `Dr. ${raw}`;
  }

  loadRecord(id: number): void {
    this.loading.set(true);
    this.service.getById(id).subscribe({
      next: (res) => {
        this.record.set(res.record);
        this.diagnoses.set(res.diagnoses || []);

        const rxList: Prescription[] = res.prescriptions || [];
        // For each prescription, if items were not joined, load items
        rxList.forEach((rx) => {
          if (!rx.items || rx.items.length === 0) {
            this.service.getPrescription(rx.prescriptionId).subscribe({
              next: (detail) => {
                rx.items = detail.items || [];
                this.prescriptions.set([...rxList]);
              },
            });
          }
        });
        this.prescriptions.set(rxList);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.apiError(err);
        this.loading.set(false);
      },
    });
  }

  getGenderText(g: any): string {
    if (g === 0 || g === 'Male') return 'Male';
    if (g === 1 || g === 'Female') return 'Female';
    if (g === 2 || g === 'Other') return 'Other';
    return String(g || 'Unspecified');
  }

  getFahrenheit(c: number): string {
    return ((c * 9) / 5 + 32).toFixed(1);
  }

  getBmiBadgeClass(bmi: number): string {
    if (bmi < 18.5) return 'bg-info-subtle text-info border border-info';
    if (bmi < 25) return 'bg-success-subtle text-success border border-success';
    if (bmi < 30) return 'bg-warning-subtle text-warning border border-warning';
    return 'bg-danger-subtle text-danger border border-danger';
  }

  getDiagnosisTypeName(type: any): string {
    if (typeof type === 'number') {
      const names = ['Primary', 'Secondary', 'Provisional', 'Confirmed'];
      return names[type] || 'Confirmed';
    }
    return String(type || 'Confirmed');
  }

  getDiagnosisTypeClass(type: any): string {
    const name = this.getDiagnosisTypeName(type).toLowerCase();
    if (name === 'confirmed' || name === 'primary') return 'badge-soft-success';
    if (name === 'provisional') return 'badge-soft-warning';
    return 'badge-soft-secondary';
  }

  openDiagnosisModal(): void {
    this.diagnosisForm.reset({
      diagnosisName: '',
      icd10Code: '',
      diagnosisType: 'Confirmed',
      notes: '',
    });
    this.showDiagnosisModal.set(true);
  }

  saveDiagnosis(): void {
    if (this.diagnosisForm.invalid) {
      this.diagnosisForm.markAllAsTouched();
      return;
    }

    const rec = this.record();
    if (!rec) return;

    const v = this.diagnosisForm.value;
    const dto: CreateDiagnosisDto = {
      diagnosisName: v.diagnosisName || '',
      icd10Code: v.icd10Code || null,
      diagnosisType: (v.diagnosisType as any) || 'Confirmed',
      notes: v.notes || null,
    };

    this.isSaving.set(true);
    this.service.addDiagnosis(rec.recordId, dto).subscribe({
      next: (res) => {
        this.toast.success(res.message || 'Diagnosis added successfully.');
        this.isSaving.set(false);
        this.showDiagnosisModal.set(false);
        this.loadRecord(rec.recordId);
      },
      error: (err) => {
        this.toast.apiError(err);
        this.isSaving.set(false);
      },
    });
  }

  openPrescriptionModal(): void {
    const rec = this.record();
    const code = 'RX-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
    this.prescriptionForm.reset({
      prescriptionCode: code,
      adviceNotes: '',
      followUpDate: rec?.followUpDate ? rec.followUpDate.substring(0, 10) : '',
    });

    this.prescriptionItems.clear();
    this.addMedicineRow();
    this.showPrescriptionModal.set(true);
  }

  addMedicineRow(): void {
    const row = this.fb.group({
      medicineId: [null as number | null, Validators.required],
      dosageInstruction: ['1 tablet'],
      frequency: ['1+0+1'],
      duration: ['7 days'],
      quantity: [14],
      route: ['Oral'],
      instructions: ['After food'],
    });
    this.prescriptionItems.push(row);
  }

  removeMedicineRow(index: number): void {
    if (this.prescriptionItems.length > 1) {
      this.prescriptionItems.removeAt(index);
    }
  }

  savePrescription(): void {
    if (this.prescriptionForm.invalid) {
      this.prescriptionForm.markAllAsTouched();
      return;
    }

    const rec = this.record();
    if (!rec) return;

    const v = this.prescriptionForm.value;
    const itemsDto: CreatePrescriptionItemDto[] = (v.items || []).map((it: any) => ({
      medicineId: Number(it.medicineId),
      dosageInstruction: it.dosageInstruction || null,
      frequency: it.frequency || null,
      duration: it.duration || null,
      quantity: it.quantity ? Number(it.quantity) : null,
      instructions: it.instructions || null,
      route: it.route || 'Oral',
    }));

    const dto: CreatePrescriptionDto = {
      prescriptionCode: v.prescriptionCode || '',
      patientId: rec.patientId,
      doctorId: rec.doctorId,
      adviceNotes: v.adviceNotes || null,
      followUpDate: v.followUpDate ? new Date(v.followUpDate).toISOString() : null,
      items: itemsDto,
    };

    this.isSaving.set(true);
    this.service.createPrescription(rec.recordId, dto).subscribe({
      next: (res) => {
        this.toast.success(res.message || 'Prescription created successfully.');
        this.isSaving.set(false);
        this.showPrescriptionModal.set(false);
        this.loadRecord(rec.recordId);
      },
      error: (err) => {
        this.toast.apiError(err);
        this.isSaving.set(false);
      },
    });
  }

  dispensePrescription(prescriptionId: number): void {
    this.isDispensing.set(true);
    this.service.markPrescriptionDispensed(prescriptionId).subscribe({
      next: (res) => {
        this.toast.success(res.message || 'Prescription marked as dispensed.');
        this.isDispensing.set(false);
        this.loadRecord(this.recordId());
      },
      error: (err) => {
        this.toast.apiError(err);
        this.isDispensing.set(false);
      },
    });
  }

  printRecord(): void {
    window.print();
  }
}
