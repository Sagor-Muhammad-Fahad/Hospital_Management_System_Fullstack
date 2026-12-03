import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { I18nService } from '../../../core/services/i18n.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ToastService } from '../../../core/services/toast.service';
import { extractApiError } from '../../../core/utils/error.util';
import { HttpErrorResponse } from '@angular/common/http';
import { FieldError, isInvalid } from '../../../shared/components/field-error/field-error';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

const PORTAL_STAFF_ROLES = ['Admin', 'Doctor', 'Receptionist', 'Nurse', 'Pharmacist', 'LabTechnician', 'Accountant'];

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, FieldError],
  templateUrl: './login.html',
  styleUrl: '../auth.scss',
})
export class Login {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  readonly i18n = inject(I18nService);
  readonly theme = inject(ThemeService);

  readonly loading = signal(false);
  readonly showPass = signal(false);
  readonly error = signal<string | null>(null);
  readonly invalid = isInvalid;

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.toast.success(this.i18n.t('auth.loginSuccess', { name: res.user.username }));
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        if (returnUrl) {
          this.router.navigateByUrl(returnUrl);
          return;
        }
        const isStaff = (res.user.roles ?? []).some((r) => PORTAL_STAFF_ROLES.includes(r));
        this.router.navigateByUrl(isStaff ? '/dashboard' : '/appointments/new');
      },
      error: (err: unknown) => {
        this.loading.set(false);
        if (err instanceof HttpErrorResponse && err.status === 0) {
          this.error.set(this.i18n.t('common.networkError'));
        } else if (err instanceof HttpErrorResponse && err.status === 401) {
          this.error.set(this.i18n.t('auth.loginFailed'));
        } else {
          this.error.set(extractApiError(err) ?? this.i18n.t('auth.loginFailed'));
        }
      },
    });
  }
}
