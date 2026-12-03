import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PreferredLanguage } from '../../../core/models/auth.models';
import { AuthService } from '../../../core/services/auth.service';
import { I18nService } from '../../../core/services/i18n.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ToastService } from '../../../core/services/toast.service';
import { extractApiError } from '../../../core/utils/error.util';
import { BD_PHONE_PATTERN } from '../../../core/utils/helpers';
import { FieldError, isInvalid } from '../../../shared/components/field-error/field-error';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

/** Identity password policy: digit + lower + upper, min 6 */
const STRONG = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{6,}$/;

function matchPasswords(group: AbstractControl): ValidationErrors | null {
  const p = group.get('password')?.value;
  const c = group.get('confirmPassword')?.value;
  return p && c && p !== c ? { mismatch: true } : null;
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, FieldError],
  templateUrl: './register.html',
  styleUrl: '../auth.scss',
})
export class Register {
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
  readonly Lang = PreferredLanguage;

  readonly form = this.fb.nonNullable.group(
    {
      username: ['', [Validators.required, Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
      phoneNumber: ['', [Validators.required, Validators.pattern(BD_PHONE_PATTERN)]],
      password: ['', [Validators.required, Validators.minLength(6), Validators.pattern(STRONG)]],
      confirmPassword: ['', [Validators.required]],
      preferredLanguage: [PreferredLanguage.Bangla as PreferredLanguage],
    },
    { validators: matchPasswords },
  );

  passwordMessages(): Record<string, string> {
    return { pattern: this.i18n.t('auth.passwordHint') };
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    const v = this.form.getRawValue();
    this.auth.register(Object.assign({}, v, { preferredLanguage: Number(v.preferredLanguage) })).subscribe({
      next: () => {
        this.loading.set(false);
        this.i18n.setLang(Number(v.preferredLanguage) === PreferredLanguage.Bangla ? 'bn' : 'en');
        this.toast.success(this.i18n.t('auth.registerSuccess'));
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        this.router.navigate(['/login'], { queryParams: returnUrl ? { returnUrl } : undefined });
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(extractApiError(err) ?? this.i18n.t('common.errorGeneric'));
      },
    });
  }
}
