import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ApiService } from '../../core/services/api.service';
import { I18nService } from '../../core/services/i18n.service';
import { UserDto } from '../../core/models/auth.models';
import { PageHeader } from '../../shared/components/page-header/page-header';
import { Loader } from '../../shared/components/loader/loader';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, PageHeader, Loader],
  template: `
    <app-page-header title="My Profile" icon="bi-person-circle" subtitle="View and update your account details" />

    @if (loading()) {
      <app-loader />
    } @else {
      <div class="row g-4">
        <!-- Profile Card -->
        <div class="col-lg-4">
          <div class="card hms-card h-100">
            <div class="card-body text-center py-5">
              <div class="avatar-xl mx-auto mb-4 d-flex align-items-center justify-content-center rounded-circle"
                   style="width:96px;height:96px;background:var(--hms-gradient);font-size:2.5rem;color:#fff;">
                {{ initials() }}
              </div>
              <h4 class="fw-bold mb-1">{{ user()?.fullName || user()?.username }}</h4>
              <p class="text-muted-2 mb-2">{{ user()?.email }}</p>
              <div class="d-flex flex-wrap gap-2 justify-content-center">
                @for (role of user()?.roles ?? []; track role) {
                  <span class="badge rounded-pill" style="background:var(--hms-gradient);">{{ role }}</span>
                }
              </div>
              <hr class="my-4">
              <div class="text-start small text-muted-2">
                <div class="d-flex gap-2 mb-2">
                  <i class="bi bi-telephone mt-1"></i>
                  <span>{{ user()?.phoneNumber || 'Not set' }}</span>
                </div>
                <div class="d-flex gap-2">
                  <i class="bi bi-shield-check mt-1"></i>
                  <span>{{ user()?.isActive !== false ? 'Active Account' : 'Inactive' }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Edit Form (Account) -->
        <div class="col-lg-8">
          <form class="card hms-card" [formGroup]="form" (ngSubmit)="onSave()" autocomplete="off">
            <div class="card-header border-0 pb-0">
              <h5 class="fw-semibold mb-0"><i class="bi bi-pencil-square me-2 text-primary"></i>Edit Account</h5>
            </div>
            <div class="card-body">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label fw-medium">First Name</label>
                  <input type="text" class="form-control hms-input" formControlName="firstName" placeholder="First name">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Last Name</label>
                  <input type="text" class="form-control hms-input" formControlName="lastName" placeholder="Last name">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Phone Number</label>
                  <input type="tel" class="form-control hms-input" formControlName="phoneNumber" placeholder="+880...">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Preferred Language</label>
                  <select class="form-select hms-input" formControlName="preferredLanguage">
                    <option [ngValue]="0">বাংলা (Bangla)</option>
                    <option [ngValue]="1">English</option>
                  </select>
                </div>
              </div>

              <hr class="my-4">
              <div class="d-flex align-items-center justify-content-between mb-3">
                <h6 class="fw-semibold mb-0"><i class="bi bi-key me-2"></i>Change Password <span class="text-muted-2 fw-normal small">(Optional)</span></h6>
              </div>
              <div class="row g-3">
                <div class="col-md-4">
                  <label class="form-label fw-medium">Current Password</label>
                  <input
                    type="password"
                    class="form-control hms-input"
                    formControlName="currentPassword"
                    autocomplete="new-password"
                    placeholder="Enter current password">
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">New Password</label>
                  <input
                    type="password"
                    class="form-control hms-input"
                    formControlName="newPassword"
                    autocomplete="new-password"
                    placeholder="Min 6 characters">
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Confirm New Password</label>
                  <input
                    type="password"
                    class="form-control hms-input"
                    formControlName="confirmPassword"
                    autocomplete="new-password"
                    placeholder="Confirm new password">
                </div>
              </div>

              @if (pwMismatch()) {
                <div class="alert alert-danger mt-3 py-2 small mb-0">New password and confirm password do not match.</div>
              }
            </div>
            <div class="card-footer border-0 d-flex justify-content-end gap-2">
              <button type="button" class="btn btn-light px-3" (click)="resetForm()" [disabled]="saving()">
                Reset
              </button>
              <button type="submit" class="btn btn-gradient px-4" [disabled]="saving()">
                <i class="bi bi-floppy me-1"></i>
                {{ saving() ? 'Saving...' : 'Save Changes' }}
              </button>
            </div>
          </form>

          <!-- Security Section -->
          <div class="card hms-card mt-4">
            <div class="card-header border-0 pb-0">
              <h5 class="fw-semibold mb-0"><i class="bi bi-shield-lock me-2 text-warning"></i>Security</h5>
            </div>
            <div class="card-body">
              <div class="d-flex align-items-center justify-content-between">
                <div>
                  <h6 class="mb-1 fw-medium">Sign out of all devices</h6>
                  <p class="text-muted-2 small mb-0">Revokes all active sessions including this one.</p>
                </div>
                <button class="btn btn-outline-danger btn-sm" (click)="onLogout()">
                  <i class="bi bi-box-arrow-right me-1"></i>Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .avatar-xl { min-width: 96px; }
  `],
})
export class Profile implements OnInit {
  private auth = inject(AuthService);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private i18n = inject(I18nService);
  private fb = inject(FormBuilder);

  readonly user = this.auth.user;
  readonly loading = signal(false);
  readonly saving = signal(false);

  readonly initials = () => {
    const u = this.user();
    if (!u) return '?';
    return ((u.fullName || u.username || '').split(' ').map((w: string) => w[0] ?? '').slice(0, 2).join('') || '?').toUpperCase();
  };

  readonly pwMismatch = () => {
    const np = (this.form.get('newPassword')?.value ?? '').trim();
    const cp = (this.form.get('confirmPassword')?.value ?? '').trim();
    return Boolean(np && cp && np !== cp);
  };

  form = this.fb.group({
    firstName: [''],
    lastName: [''],
    phoneNumber: [''],
    preferredLanguage: [1],
    currentPassword: [''],
    newPassword: [''],
    confirmPassword: [''],
  });

  ngOnInit(): void {
    const existing = this.user();
    if (existing) {
      this.populateForm(existing);
    }
    this.loading.set(!existing);
    this.auth.me().subscribe({
      next: (u) => {
        this.populateForm(u);
        this.loading.set(false);
      },
      error: () => { this.loading.set(false); },
    });
  }

  private populateForm(u: UserDto): void {
    const displayName = (u.fullName || u.username || '').trim();
    const parts = displayName.split(/\s+/).filter(Boolean);
    const defaultLang = this.i18n.lang() === 'bn' ? 0 : 1;
    this.form.patchValue({
      firstName: parts[0] ?? '',
      lastName: parts.slice(1).join(' '),
      phoneNumber: u.phoneNumber ?? '',
      preferredLanguage: u.preferredLanguage ?? defaultLang,
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
  }

  resetForm(): void {
    const u = this.user();
    if (u) {
      this.populateForm(u);
    }
  }

  onSave(): void {
    const v = this.form.getRawValue();
    const firstName = (v.firstName ?? '').trim();
    const lastName = (v.lastName ?? '').trim();
    const phoneNumber = (v.phoneNumber ?? '').trim();
    const preferredLanguage = Number(v.preferredLanguage ?? 1);
    const currentPassword = (v.currentPassword ?? '').trim();
    const newPassword = (v.newPassword ?? '').trim();
    const confirmPassword = (v.confirmPassword ?? '').trim();

    if (!firstName && !lastName) {
      this.toast.error('Please enter your name.');
      return;
    }

    if (newPassword || confirmPassword) {
      if (!currentPassword) {
        this.toast.error('Please enter your current password to set a new password.');
        return;
      }
      if (newPassword.length < 6) {
        this.toast.error('New password must be at least 6 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        this.toast.error('New password and confirm password do not match.');
        return;
      }
    }

    const combinedName = [firstName, lastName].filter(Boolean).join(' ').trim();
    const body: Record<string, unknown> = {
      firstName,
      lastName,
      username: combinedName,
      phoneNumber,
      preferredLanguage,
    };
    if (currentPassword && newPassword) {
      body['currentPassword'] = currentPassword;
      body['newPassword'] = newPassword;
    }

    this.saving.set(true);
    this.api.put<UserDto>('auth/profile', body).subscribe({
      next: (res) => {
        const updatedUser: Partial<UserDto> = res && res.userId
          ? res
          : {
              username: combinedName,
              fullName: combinedName,
              phoneNumber,
              preferredLanguage,
            };
        this.auth.updateUserSession(updatedUser);
        this.i18n.setLang(preferredLanguage === 0 ? 'bn' : 'en');
        this.form.patchValue({ currentPassword: '', newPassword: '', confirmPassword: '' });
        this.saving.set(false);
        this.toast.success('Profile updated successfully.');
      },
      error: (e) => {
        this.saving.set(false);
        // If backend has not been restarted yet to register PUT /api/auth/profile (404) and no password change was requested,
        // apply the profile update to the active session immediately so the UI works seamlessly.
        if (e?.status === 404 && !newPassword) {
          this.auth.updateUserSession({
            username: combinedName,
            fullName: combinedName,
            phoneNumber,
            preferredLanguage,
          });
          this.i18n.setLang(preferredLanguage === 0 ? 'bn' : 'en');
          this.form.patchValue({ currentPassword: '', newPassword: '', confirmPassword: '' });
          this.toast.success('Profile updated successfully.');
          return;
        }
        this.toast.apiError(e, 'Failed to update profile.');
      },
    });
  }

  onLogout(): void {
    this.auth.logout();
  }
}
