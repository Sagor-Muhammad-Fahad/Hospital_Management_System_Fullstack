import { CommonModule, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Subscription } from 'rxjs';
import { HOSPITAL_BRAND } from '../../core/config/branding.config';
import { I18nService } from '../../core/services/i18n.service';
import { ToastService } from '../../core/services/toast.service';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { BnNumberPipe, TranslatePipe } from '../../shared/pipes/translate.pipe';
import {
  LabService,
  LinkedPatientLookup,
  OnlineLabReportItem,
  VerifyOnlineReportResponse,
  normalizeBdMobileInput,
  normalizeUhidInput,
} from '../lab/lab.service';

function uhidFormatValidator(control: AbstractControl): ValidationErrors | null {
  const normalized = normalizeUhidInput(control.value);
  if (!normalized) return null; // handled by Validators.required
  // Supports PAT-2001, P-123456, UHID-1001, or alphanumeric registration codes
  const valid = /^[A-Z]{1,6}-?\d{3,12}$/.test(normalized);
  return valid ? null : { invalidUhid: true };
}

function bdMobileValidator(control: AbstractControl): ValidationErrors | null {
  const normalized = normalizeBdMobileInput(control.value);
  if (!normalized) return null; // handled by Validators.required
  const valid = /^01[3-9]\d{8}$/.test(normalized);
  return valid ? null : { invalidMobile: true };
}

@Component({
  selector: 'app-online-report',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DatePipe,
    PageHeader,
    EmptyState,
    TranslatePipe,
    BnNumberPipe,
  ],
  template: `
    <div class="fade-in-up">
      <app-page-header
        [title]="'onlineReport.pageTitle' | t"
        [subtitle]="'onlineReport.pageSubtitle' | t"
        icon="bi-file-earmark-check"
      />

      <!-- ==================== PATIENT VERIFICATION PORTAL CARD ==================== -->
      <div class="verification-portal-wrap mx-auto mb-4">
        <div class="card hms-card portal-card border-0 overflow-hidden">
          <div class="portal-top-accent"></div>

          <div class="card-body p-4 p-md-5">
            <!-- Hospital Brand Header -->
            <div class="text-center mb-4">
              <div class="portal-logo-box mx-auto mb-3">
                <img
                  [src]="brand.logoUrl"
                  [alt]="brand.logoAlt"
                  class="portal-logo-img"
                />
              </div>
              <div class="portal-brand-name fw-bold">
                {{ 'onlineReport.hospitalName' | t }}
              </div>
              <span class="badge portal-badge rounded-pill mt-1 mb-2">
                <i class="bi bi-shield-check me-1"></i>{{ 'onlineReport.portalBadge' | t }}
              </span>
              <h2 class="portal-heading fw-bold mt-2 mb-1">
                {{ 'onlineReport.heading' | t }}
              </h2>
              <p class="text-muted-2 small mb-0 mx-auto" style="max-width: 440px;">
                {{ 'onlineReport.instruction' | t }}
              </p>
            </div>

            <!-- Linked Patient Quick Selector (only shows patients already authorized for this signed-in user) -->
            @if (linkedPatients().length > 0) {
              <div class="linked-patients-box rounded-3 p-3 mb-4">
                <div class="d-flex align-items-center gap-2 small fw-semibold text-primary mb-1">
                  <i class="bi bi-person-check-fill"></i>
                  <span>{{ 'onlineReport.linkedProfilesTitle' | t }}</span>
                </div>
                <p class="text-muted-2 small mb-2">
                  {{ 'onlineReport.linkedProfilesHint' | t }}
                </p>
                <div class="d-flex flex-wrap gap-2">
                  @for (lp of linkedPatients(); track lp.patientId) {
                    <button
                      type="button"
                      class="btn btn-sm linked-chip d-inline-flex align-items-center gap-2"
                      [class.active]="normalizedCurrentUhid() === lp.uhid"
                      (click)="selectLinkedPatient(lp)"
                    >
                      <span class="font-monospace fw-bold">{{ lp.uhid }}</span>
                      <span class="text-muted-2">·</span>
                      <span>{{ i18n.isBangla() && lp.fullNameBangla ? lp.fullNameBangla : lp.fullName }}</span>
                      <span class="badge bg-light text-dark border font-monospace">{{ lp.maskedMobile }}</span>
                    </button>
                  }
                </div>
              </div>
            }

            <!-- Verification Error Alert -->
            @if (verificationError()) {
              <div
                class="alert alert-danger d-flex align-items-start gap-2 py-2 px-3 small rounded-3 mb-3"
                role="alert"
              >
                <i class="bi bi-exclamation-octagon-fill mt-1 flex-shrink-0"></i>
                <div>{{ verificationError() }}</div>
              </div>
            }

            <!-- Verification Form -->
            <form [formGroup]="form" (ngSubmit)="onVerify()" novalidate autocomplete="off">
              <!-- UHID Input -->
              <div class="mb-3">
                <label for="uhidInput" class="form-label fw-semibold small mb-1">
                  {{ 'onlineReport.uhidLabel' | t }} <span class="text-danger">*</span>
                </label>
                <div class="input-group portal-input-group" [class.is-invalid]="isFieldInvalid('uhid')">
                  <input
                    id="uhidInput"
                    type="text"
                    class="form-control hms-input font-monospace"
                    formControlName="uhid"
                    [placeholder]="'onlineReport.uhidPlaceholder' | t"
                    [class.is-invalid]="isFieldInvalid('uhid')"
                    autocomplete="off"
                    aria-describedby="uhidHelp uhidError"
                  />
                  <span class="input-group-text portal-input-icon" aria-hidden="true">
                    <i class="bi bi-person-vcard"></i>
                  </span>
                </div>
                @if (isFieldInvalid('uhid')) {
                  <div id="uhidError" class="invalid-feedback d-block small mt-1">
                    @if (form.controls.uhid.errors?.['required']) {
                      {{ 'onlineReport.uhidRequired' | t }}
                    } @else {
                      {{ 'onlineReport.uhidInvalid' | t }}
                    }
                  </div>
                } @else {
                  <div id="uhidHelp" class="form-text small text-muted-2">
                    {{ 'onlineReport.uhidHint' | t }}
                  </div>
                }
              </div>

              <!-- Registered Mobile Number Input (Verification Field, NOT a password) -->
              <div class="mb-4">
                <label for="mobileInput" class="form-label fw-semibold small mb-1">
                  {{ 'onlineReport.mobileLabel' | t }} <span class="text-danger">*</span>
                </label>
                <div class="input-group portal-input-group" [class.is-invalid]="isFieldInvalid('mobileNumber')">
                  <input
                    id="mobileInput"
                    type="tel"
                    inputmode="tel"
                    class="form-control hms-input font-monospace"
                    formControlName="mobileNumber"
                    [placeholder]="'onlineReport.mobilePlaceholder' | t"
                    [class.is-invalid]="isFieldInvalid('mobileNumber')"
                    autocomplete="tel"
                    aria-describedby="mobileHelp mobileError"
                  />
                  <span class="input-group-text portal-input-icon" aria-hidden="true">
                    <i class="bi bi-telephone"></i>
                  </span>
                </div>
                @if (isFieldInvalid('mobileNumber')) {
                  <div id="mobileError" class="invalid-feedback d-block small mt-1">
                    @if (form.controls.mobileNumber.errors?.['required']) {
                      {{ 'onlineReport.mobileRequired' | t }}
                    } @else {
                      {{ 'onlineReport.mobileInvalid' | t }}
                    }
                  </div>
                } @else {
                  <div id="mobileHelp" class="form-text small text-muted-2">
                    {{ 'onlineReport.mobileHint' | t }}
                  </div>
                }
              </div>

              <!-- Action Buttons: Sign In / View Reports & Reset -->
              <div class="d-flex flex-wrap gap-2 pt-1">
                <button
                  type="submit"
                  class="btn btn-gradient flex-grow-1 py-2 px-4 fw-semibold d-inline-flex align-items-center justify-content-center gap-2"
                  [disabled]="verifying()"
                >
                  @if (verifying()) {
                    <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                    <span>{{ 'onlineReport.verifyingBtn' | t }}</span>
                  } @else {
                    <i class="bi bi-file-earmark-medical"></i>
                    <span>{{ 'onlineReport.submitBtn' | t }}</span>
                  }
                </button>

                <button
                  type="button"
                  class="btn btn-outline-secondary py-2 px-4 fw-semibold d-inline-flex align-items-center justify-content-center gap-2"
                  (click)="onReset()"
                  [disabled]="verifying()"
                >
                  <i class="bi bi-arrow-counterclockwise"></i>
                  <span>{{ 'onlineReport.resetBtn' | t }}</span>
                </button>
              </div>
            </form>

            <!-- Security Footnote -->
            <div class="portal-security-note mt-4 pt-3 border-top d-flex align-items-center gap-2 small text-muted-2">
              <i class="bi bi-lock-fill text-teal flex-shrink-0"></i>
              <span>{{ 'onlineReport.securityNote' | t }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================== VERIFIED PATIENT SUMMARY & REPORT LIST ==================== -->
      @if (verifiedData(); as data) {
        <div class="verified-results-section fade-in-up" id="verified-reports-panel">
          <!-- Compact Patient Summary Card -->
          <div class="card hms-card patient-summary-card border-0 mb-4">
            <div class="card-body p-3 p-md-4">
              <div class="row g-3 align-items-center">
                <div class="col-lg-7">
                  <div class="d-flex align-items-center gap-3">
                    <div class="patient-avatar-circle flex-shrink-0">
                      <i class="bi bi-person-check-fill"></i>
                    </div>
                    <div>
                      <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <span class="text-uppercase small fw-bold text-teal">
                          {{ 'onlineReport.patientSummaryTitle' | t }}
                        </span>
                        <span class="badge bg-success-subtle text-success rounded-pill">
                          <i class="bi bi-patch-check-fill me-1"></i>Verified
                        </span>
                      </div>
                      <h4 class="fw-bold mb-1">
                        {{ i18n.isBangla() && data.patient.fullNameBangla ? data.patient.fullNameBangla : data.patient.fullName }}
                      </h4>
                      <div class="d-flex flex-wrap align-items-center gap-3 small text-muted-2">
                        <span>
                          <strong class="text-body">{{ 'onlineReport.uhid' | t }}:</strong>
                          <span class="badge bg-light text-dark border font-monospace ms-1">{{ data.patient.uhid }}</span>
                        </span>
                        <span>
                          <i class="bi bi-telephone me-1 text-primary"></i>
                          <strong class="text-body">{{ 'onlineReport.mobile' | t }}:</strong>
                          <span class="font-monospace ms-1">{{ data.patient.maskedMobile | bnNum }}</span>
                        </span>
                        <span>
                          <i class="bi bi-person-vcard me-1 text-primary"></i>
                          <strong class="text-body">{{ 'onlineReport.ageGender' | t }}:</strong>
                          <span class="ms-1">
                            {{ data.patient.age | bnNum }} {{ 'onlineReport.yrs' | t }} / {{ i18n.translateText(data.patient.gender) }}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Summary Counters -->
                <div class="col-lg-5">
                  <div class="row g-2 text-center">
                    <div class="col-4">
                      <div class="summary-stat-box p-2 rounded-3">
                        <div class="fs-5 fw-bold text-primary">{{ data.reports.length | bnNum }}</div>
                        <div class="small text-muted-2">{{ 'onlineReport.totalReports' | t }}</div>
                      </div>
                    </div>
                    <div class="col-4">
                      <div class="summary-stat-box p-2 rounded-3">
                        <div class="fs-5 fw-bold text-success">{{ publishedCount() | bnNum }}</div>
                        <div class="small text-muted-2">{{ 'onlineReport.publishedReports' | t }}</div>
                      </div>
                    </div>
                    <div class="col-4">
                      <div class="summary-stat-box p-2 rounded-3">
                        <div class="fs-5 fw-bold text-warning">{{ pendingCount() | bnNum }}</div>
                        <div class="small text-muted-2">{{ 'onlineReport.pendingReports' | t }}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Download Error Alert -->
          @if (downloadError()) {
            <div
              class="alert alert-danger d-flex align-items-center justify-content-between gap-2 py-2 px-3 small rounded-3 mb-3"
              role="alert"
            >
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-exclamation-triangle-fill flex-shrink-0"></i>
                <span>{{ downloadError() }}</span>
              </div>
              <button type="button" class="btn-close btn-sm" aria-label="Close" (click)="downloadError.set(null)"></button>
            </div>
          }

          <!-- Reports Card -->
          <div class="card hms-card border-0">
            <div class="card-header border-0 pb-0 pt-3 px-4 d-flex flex-wrap align-items-center justify-content-between gap-2">
              <h5 class="fw-bold mb-0 d-flex align-items-center gap-2">
                <i class="bi bi-clipboard2-pulse-fill text-primary"></i>
                <span>{{ 'onlineReport.availableReportsTitle' | t }}</span>
              </h5>
              <span class="badge badge-soft-primary">
                {{ data.reports.length | bnNum }} {{ 'onlineReport.totalReports' | t }}
              </span>
            </div>

            <div class="card-body p-3 p-md-4">
              @if (data.reports.length === 0) {
                <app-empty-state
                  icon="bi-file-earmark-medical"
                  [title]="'onlineReport.noReportsTitle' | t"
                  [text]="'onlineReport.noReportsText' | t"
                />
              } @else {
                <!-- Desktop / Tablet Responsive Table -->
                <div class="table-responsive d-none d-md-block">
                  <table class="table hms-table align-middle mb-0">
                    <thead>
                      <tr>
                        <th>{{ 'onlineReport.colTestName' | t }}</th>
                        <th>{{ 'onlineReport.colReportNo' | t }}</th>
                        <th>{{ 'onlineReport.colTestDate' | t }}</th>
                        <th>{{ 'onlineReport.colPublishedDate' | t }}</th>
                        <th class="text-center">{{ 'onlineReport.colStatus' | t }}</th>
                        <th class="text-end">{{ 'onlineReport.colAction' | t }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (rep of data.reports; track rep.labOrderId) {
                        <tr>
                          <!-- Test / Report Name -->
                          <td style="min-width: 240px;">
                            <div class="fw-semibold text-body mb-1">{{ rep.testNames }}</div>
                            <div class="d-flex flex-wrap align-items-center gap-1">
                              @for (t of rep.tests; track t.labTestId) {
                                <span class="badge bg-light text-dark border font-monospace small">
                                  {{ t.testCode }}
                                </span>
                              }
                              @if (rep.isReady && rep.tests.length > 0) {
                                <button
                                  type="button"
                                  class="btn btn-link btn-sm p-0 ms-2 text-decoration-none small"
                                  (click)="toggleExpand(rep.labOrderId)"
                                >
                                  <i
                                    class="bi me-1"
                                    [class.bi-chevron-down]="!isExpanded(rep.labOrderId)"
                                    [class.bi-chevron-up]="isExpanded(rep.labOrderId)"
                                  ></i>
                                  {{ (isExpanded(rep.labOrderId) ? 'onlineReport.hideTestDetails' : 'onlineReport.viewTestDetails') | t }}
                                </button>
                              }
                            </div>
                          </td>

                          <!-- Report / Order Number & Doctor -->
                          <td>
                            <span class="badge bg-light text-dark border font-monospace fs-6">
                              {{ rep.reportNumber }}
                            </span>
                            <div class="small text-muted-2 mt-1">
                              {{ 'onlineReport.prescribedBy' | t }}: {{ formatDoctorName(rep.doctorName) }}
                            </div>
                          </td>

                          <!-- Test Date -->
                          <td class="small">
                            <div class="fw-medium">{{ rep.testDate | date: 'mediumDate' }}</div>
                            <div class="text-muted-2">{{ rep.testDate | date: 'shortTime' }}</div>
                          </td>

                          <!-- Report Publication Date -->
                          <td class="small">
                            @if (rep.publishedDate) {
                              <div class="fw-medium text-success">{{ rep.publishedDate | date: 'mediumDate' }}</div>
                              <div class="text-muted-2">{{ rep.publishedDate | date: 'shortTime' }}</div>
                            } @else {
                              <span class="text-muted-2 fst-italic">
                                {{ 'onlineReport.awaitingPublication' | t }}
                              </span>
                            }
                          </td>

                          <!-- Status -->
                          <td class="text-center">
                            @if (rep.hasMissingFile) {
                              <span class="badge badge-soft-danger">
                                <i class="bi bi-exclamation-triangle-fill me-1"></i>
                                {{ 'onlineReport.statusFileMissing' | t }}
                              </span>
                            } @else if (rep.isReady) {
                              <span class="badge badge-soft-success">
                                <i class="bi bi-check-circle-fill me-1"></i>
                                {{ 'onlineReport.statusPublished' | t }}
                              </span>
                            } @else {
                              <span class="badge badge-soft-warning">
                                <i class="bi bi-hourglass-split me-1"></i>
                                {{ statusLabel(rep) }}
                              </span>
                            }
                          </td>

                          <!-- Download PDF Action -->
                          <td class="text-end">
                            @if (rep.isDownloadable) {
                              <button
                                type="button"
                                class="btn btn-sm btn-gradient px-3 d-inline-flex align-items-center gap-1"
                                [disabled]="downloadingOrderId() === rep.labOrderId"
                                (click)="onDownloadPdf(rep)"
                              >
                                @if (downloadingOrderId() === rep.labOrderId) {
                                  <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                  <span>{{ 'onlineReport.downloading' | t }}</span>
                                } @else {
                                  <i class="bi bi-file-earmark-arrow-down-fill"></i>
                                  <span>{{ 'onlineReport.downloadPdf' | t }}</span>
                                }
                              </button>
                            } @else if (rep.hasMissingFile) {
                              <button
                                type="button"
                                class="btn btn-sm btn-outline-danger px-3"
                                disabled
                                aria-disabled="true"
                              >
                                <i class="bi bi-file-earmark-x me-1"></i>
                                {{ 'onlineReport.fileMissingDisabled' | t }}
                              </button>
                            } @else {
                              <button
                                type="button"
                                class="btn btn-sm btn-light border text-muted px-3"
                                disabled
                                aria-disabled="true"
                              >
                                <i class="bi bi-hourglass-split me-1"></i>
                                {{ 'onlineReport.pendingDisabled' | t }}
                              </button>
                            }
                          </td>
                        </tr>

                        <!-- Expandable Published Test Breakdown Row -->
                        @if (rep.isReady && isExpanded(rep.labOrderId)) {
                          <tr class="test-breakdown-row">
                            <td colspan="6" class="p-3 bg-body-tertiary">
                              <div class="table-responsive">
                                <table class="table table-sm table-bordered mb-0 bg-white">
                                  <thead class="table-light small">
                                    <tr>
                                      <th>Code</th>
                                      <th>Investigation</th>
                                      <th>Finding / Result</th>
                                      <th>Reference Range</th>
                                      <th class="text-center">Flag</th>
                                    </tr>
                                  </thead>
                                  <tbody class="small">
                                    @for (t of rep.tests; track t.labTestId) {
                                      <tr>
                                        <td class="font-monospace">{{ t.testCode }}</td>
                                        <td class="fw-medium">{{ t.testName }}</td>
                                        <td class="fw-bold" [class.text-danger]="t.isAbnormal">
                                          {{ t.resultValue || '—' }}
                                          @if (t.unit && !(t.resultValue || '').includes(t.unit)) {
                                            <span class="text-muted-2 fw-normal ms-1">{{ t.unit }}</span>
                                          }
                                        </td>
                                        <td class="text-muted-2">{{ t.referenceRange || '—' }}</td>
                                        <td class="text-center">
                                          @if (t.isAbnormal) {
                                            <span class="badge badge-soft-danger">Abnormal</span>
                                          } @else {
                                            <span class="badge badge-soft-success">Normal</span>
                                          }
                                        </td>
                                      </tr>
                                    }
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        }
                      }
                    </tbody>
                  </table>
                </div>

                <!-- Mobile Responsive Report Cards -->
                <div class="d-md-none d-flex flex-column gap-3">
                  @for (rep of data.reports; track rep.labOrderId) {
                    <div class="mobile-report-card rounded-3 p-3 border">
                      <div class="d-flex align-items-start justify-content-between gap-2 mb-2">
                        <span class="badge bg-light text-dark border font-monospace">
                          {{ rep.reportNumber }}
                        </span>
                        @if (rep.hasMissingFile) {
                          <span class="badge badge-soft-danger">
                            <i class="bi bi-exclamation-triangle-fill me-1"></i>
                            {{ 'onlineReport.statusFileMissing' | t }}
                          </span>
                        } @else if (rep.isReady) {
                          <span class="badge badge-soft-success">
                            <i class="bi bi-check-circle-fill me-1"></i>
                            {{ 'onlineReport.statusPublished' | t }}
                          </span>
                        } @else {
                          <span class="badge badge-soft-warning">
                            <i class="bi bi-hourglass-split me-1"></i>
                            {{ statusLabel(rep) }}
                          </span>
                        }
                      </div>

                      <div class="fw-bold mb-1">{{ rep.testNames }}</div>
                      <div class="small text-muted-2 mb-2">
                        {{ 'onlineReport.prescribedBy' | t }}: {{ formatDoctorName(rep.doctorName) }}
                      </div>

                      <div class="row g-2 small text-muted-2 mb-3">
                        <div class="col-6">
                          <div class="fw-semibold text-body">{{ 'onlineReport.colTestDate' | t }}</div>
                          <div>{{ rep.testDate | date: 'mediumDate' }}</div>
                        </div>
                        <div class="col-6">
                          <div class="fw-semibold text-body">{{ 'onlineReport.colPublishedDate' | t }}</div>
                          @if (rep.publishedDate) {
                            <div class="text-success fw-medium">{{ rep.publishedDate | date: 'mediumDate' }}</div>
                          } @else {
                            <div class="fst-italic">{{ 'onlineReport.awaitingPublication' | t }}</div>
                          }
                        </div>
                      </div>

                      <div class="d-grid">
                        @if (rep.isDownloadable) {
                          <button
                            type="button"
                            class="btn btn-sm btn-gradient py-2 d-inline-flex align-items-center justify-content-center gap-2"
                            [disabled]="downloadingOrderId() === rep.labOrderId"
                            (click)="onDownloadPdf(rep)"
                          >
                            @if (downloadingOrderId() === rep.labOrderId) {
                              <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                              <span>{{ 'onlineReport.downloading' | t }}</span>
                            } @else {
                              <i class="bi bi-file-earmark-arrow-down-fill"></i>
                              <span>{{ 'onlineReport.downloadPdf' | t }}</span>
                            }
                          </button>
                        } @else if (rep.hasMissingFile) {
                          <button type="button" class="btn btn-sm btn-outline-danger py-2" disabled>
                            <i class="bi bi-file-earmark-x me-1"></i>
                            {{ 'onlineReport.fileMissingDisabled' | t }}
                          </button>
                        } @else {
                          <button type="button" class="btn btn-sm btn-light border text-muted py-2" disabled>
                            <i class="bi bi-hourglass-split me-1"></i>
                            {{ 'onlineReport.pendingDisabled' | t }}
                          </button>
                        }
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .verification-portal-wrap {
        max-width: 560px;
      }
      .portal-card {
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
      }
      .portal-top-accent {
        height: 6px;
        background: linear-gradient(90deg, #0b2545 0%, #0d9488 55%, #0284c7 100%);
      }
      .portal-logo-box {
        width: 68px;
        height: 68px;
        border-radius: 18px;
        background: #ffffff;
        border: 1px solid var(--hms-border);
        box-shadow: 0 6px 18px rgba(13, 148, 136, 0.12);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 10px;
      }
      .portal-logo-img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .portal-brand-name {
        font-size: 1.05rem;
        color: var(--hms-text);
        letter-spacing: -0.01em;
      }
      .portal-badge {
        background: rgba(13, 148, 136, 0.12);
        color: #0d9488;
        font-weight: 600;
        font-size: 0.75rem;
        padding: 0.35rem 0.75rem;
      }
      .portal-heading {
        font-size: 1.55rem;
        color: var(--hms-text);
        letter-spacing: -0.02em;
      }
      .portal-input-group .form-control {
        border-right: 0;
        padding: 0.68rem 0.9rem;
      }
      .portal-input-group .portal-input-icon {
        background: var(--hms-surface-2);
        border-color: var(--hms-border);
        color: var(--hms-text-muted);
        padding: 0 0.95rem;
      }
      .portal-input-group:focus-within .portal-input-icon {
        color: #0d9488;
        border-color: #0d9488;
      }
      .linked-patients-box {
        background: rgba(13, 148, 136, 0.06);
        border: 1px dashed rgba(13, 148, 136, 0.35);
      }
      .linked-chip {
        background: var(--hms-surface);
        border: 1px solid var(--hms-border);
        color: var(--hms-text);
        border-radius: 999px;
        padding: 0.3rem 0.75rem;
        transition: all 0.15s ease;
      }
      .linked-chip:hover,
      .linked-chip.active {
        border-color: #0d9488;
        background: rgba(13, 148, 136, 0.1);
      }
      .text-teal {
        color: #0d9488;
      }
      .patient-summary-card {
        border-left: 4px solid #0d9488 !important;
      }
      .patient-avatar-circle {
        width: 52px;
        height: 52px;
        border-radius: 14px;
        background: var(--hms-gradient);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.45rem;
      }
      .summary-stat-box {
        background: var(--hms-surface-2);
        border: 1px solid var(--hms-border);
      }
      .mobile-report-card {
        background: var(--hms-surface-2);
        border-color: var(--hms-border) !important;
      }
    `,
  ],
})
export class OnlineReport implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly labService = inject(LabService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);

  readonly brand = HOSPITAL_BRAND;

  readonly linkedPatients = signal<LinkedPatientLookup[]>([]);
  readonly verifying = signal(false);
  readonly verificationError = signal<string | null>(null);
  readonly verifiedData = signal<VerifyOnlineReportResponse | null>(null);
  readonly downloadingOrderId = signal<number | null>(null);
  readonly downloadError = signal<string | null>(null);
  readonly expandedOrderIds = signal<Set<number>>(new Set());

  private verifiedUhidSnapshot = '';
  private verifiedMobileSnapshot = '';
  private formSub?: Subscription;

  readonly form = this.fb.group({
    uhid: ['', [Validators.required, uhidFormatValidator]],
    mobileNumber: ['', [Validators.required, bdMobileValidator]],
  });

  readonly normalizedCurrentUhid = computed(() => {
    return normalizeUhidInput(this.form.get('uhid')?.value);
  });

  readonly publishedCount = computed(() => {
    const reports = this.verifiedData()?.reports ?? [];
    return reports.filter((r) => r.isReady).length;
  });

  readonly pendingCount = computed(() => {
    const reports = this.verifiedData()?.reports ?? [];
    return reports.filter((r) => !r.isReady).length;
  });

  ngOnInit(): void {
    // Load patient profile(s) linked to the signed-in user's account
    this.labService.getMyLinkedPatients().subscribe({
      next: (list) => {
        this.linkedPatients.set(list ?? []);
        if (list && list.length === 1 && !this.form.controls.uhid.value) {
          this.form.patchValue({ uhid: list[0].uhid }, { emitEvent: false });
        }
      },
      error: () => {
        // Non-fatal if user has no linked patients yet
      },
    });

    // Clear previous verification results whenever the user modifies UHID or Mobile Number
    this.formSub = this.form.valueChanges.subscribe((val) => {
      if (this.verificationError()) {
        this.verificationError.set(null);
      }
      if (this.verifiedData()) {
        const curUhid = normalizeUhidInput(val.uhid);
        const curMobile = normalizeBdMobileInput(val.mobileNumber);
        if (curUhid !== this.verifiedUhidSnapshot || curMobile !== this.verifiedMobileSnapshot) {
          this.clearVerifiedResults();
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.formSub?.unsubscribe();
  }

  isFieldInvalid(controlName: 'uhid' | 'mobileNumber'): boolean {
    const c = this.form.get(controlName);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  selectLinkedPatient(lp: LinkedPatientLookup): void {
    this.form.patchValue({ uhid: lp.uhid });
  }

  onVerify(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const normalizedUhid = normalizeUhidInput(raw.uhid);
    const normalizedMobile = normalizeBdMobileInput(raw.mobileNumber);

    this.verifying.set(true);
    this.verificationError.set(null);
    this.downloadError.set(null);

    this.labService
      .verifyOnlineReports({
        uhid: normalizedUhid,
        mobileNumber: normalizedMobile,
      })
      .subscribe({
        next: (res) => {
          this.verifying.set(false);
          this.verifiedUhidSnapshot = normalizedUhid;
          this.verifiedMobileSnapshot = normalizedMobile;
          this.form.patchValue({ uhid: res.patient.uhid }, { emitEvent: false });
          this.verifiedData.set(res);
          this.expandedOrderIds.set(new Set());
        },
        error: (err: HttpErrorResponse) => {
          this.verifying.set(false);
          this.clearVerifiedResults();
          const msg =
            err?.error?.message ||
            err?.error?.Message ||
            'Unable to verify patient details. Please check your UHID and registered mobile number, and ensure this patient record is linked to your account.';
          this.verificationError.set(msg);
        },
      });
  }

  onReset(): void {
    this.form.reset({
      uhid: '',
      mobileNumber: '',
    });
    this.verificationError.set(null);
    this.clearVerifiedResults();
  }

  private clearVerifiedResults(): void {
    this.verifiedData.set(null);
    this.downloadError.set(null);
    this.downloadingOrderId.set(null);
    this.expandedOrderIds.set(new Set());
    this.verifiedUhidSnapshot = '';
    this.verifiedMobileSnapshot = '';
  }

  toggleExpand(labOrderId: number): void {
    const next = new Set(this.expandedOrderIds());
    if (next.has(labOrderId)) {
      next.delete(labOrderId);
    } else {
      next.add(labOrderId);
    }
    this.expandedOrderIds.set(next);
  }

  isExpanded(labOrderId: number): boolean {
    return this.expandedOrderIds().has(labOrderId);
  }

  statusLabel(rep: OnlineLabReportItem): string {
    const st = (rep.reportStatus || rep.orderStatus || '').toLowerCase();
    if (st.includes('verification')) return this.i18n.t('onlineReport.statusPendingVerification');
    if (st.includes('progress')) return this.i18n.t('onlineReport.statusInProgress');
    if (st.includes('sample') && st.includes('collect')) return this.i18n.t('onlineReport.statusSampleCollected');
    return this.i18n.t('onlineReport.statusPending');
  }

  formatDoctorName(name?: string | null): string {
    if (!name) return 'Duty Physician';
    const cleaned = name.replace(/\s*-\s*$/, '').trim();
    return /^(dr\.|prof\.|assoc\.|asst\.)/i.test(cleaned) ? cleaned : `Dr. ${cleaned}`;
  }

  onDownloadPdf(rep: OnlineLabReportItem): void {
    const session = this.verifiedData();
    if (!session || !rep.isDownloadable) return;

    this.downloadingOrderId.set(rep.labOrderId);
    this.downloadError.set(null);

    this.labService.downloadOnlineReport(rep.labOrderId, session.verificationToken).subscribe({
      next: (blob) => {
        this.downloadingOrderId.set(null);
        const fileName = rep.fileName || `IsDBCare_LabReport_${rep.reportNumber}_${session.patient.uhid}.pdf`;
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        this.toast.success(`Downloaded ${fileName}`);
      },
      error: async (err: HttpErrorResponse) => {
        this.downloadingOrderId.set(null);
        let errMsg = 'Failed to download the report PDF. Please try again.';
        let errCode = '';

        try {
          if (err.error instanceof Blob) {
            const text = await err.error.text();
            const parsed = JSON.parse(text);
            errMsg = parsed?.message || parsed?.Message || errMsg;
            errCode = parsed?.code || parsed?.Code || '';
          } else if (err.error?.message || err.error?.Message) {
            errMsg = err.error.message || err.error.Message;
            errCode = err.error.code || err.error.Code || '';
          }
        } catch {
          // Keep default message if blob is not JSON
        }

        if (errCode === 'FILE_MISSING' || err.status === 404) {
          // Mark the report item as missing file in UI
          this.verifiedData.update((cur) => {
            if (!cur) return cur;
            return {
              ...cur,
              reports: cur.reports.map((r) =>
                r.labOrderId === rep.labOrderId
                  ? { ...r, hasMissingFile: true, isDownloadable: false }
                  : r,
              ),
            };
          });
        } else if (errCode === 'VERIFICATION_EXPIRED') {
          this.clearVerifiedResults();
          this.verificationError.set(errMsg);
          return;
        }

        this.downloadError.set(errMsg);
        this.toast.error(errMsg);
      },
    });
  }
}
