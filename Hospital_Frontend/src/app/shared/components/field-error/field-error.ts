import { Component, inject, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { I18nService } from '../../../core/services/i18n.service';

/**
 * Shows the first validation error of a reactive form control once touched.
 *   <input class="form-control" formControlName="email" [class.is-invalid]="invalid(form.controls.email)" />
 *   <app-field-error [control]="form.controls.email" />
 */
@Component({
  selector: 'app-field-error',
  template: `
    @if (control() && control()!.invalid && (control()!.touched || control()!.dirty)) {
      <div class="invalid-feedback d-block">{{ message() }}</div>
    }
  `,
})
export class FieldError {
  private i18n = inject(I18nService);
  readonly control = input<AbstractControl | null | undefined>(null);
  /** Optional custom messages: { pattern: 'Only digits' } */
  readonly messages = input<Record<string, string>>({});

  message(): string {
    const errs = this.control()?.errors;
    if (!errs) return '';
    const key = Object.keys(errs)[0];
    const custom = this.messages()[key];
    if (custom) return custom;
    const e = errs[key];
    switch (key) {
      case 'required':
        return this.i18n.t('common.required');
      case 'email':
        return this.i18n.t('common.invalidEmail');
      case 'minlength':
        return this.i18n.t('common.minLength', { n: e.requiredLength });
      case 'maxlength':
        return this.i18n.t('common.maxLength', { n: e.requiredLength });
      case 'min':
        return this.i18n.t('common.minValue', { n: e.min });
      case 'pattern':
        return this.i18n.t('common.invalidPhone');
      default:
        return typeof e === 'string' ? e : this.i18n.t('common.errorGeneric');
    }
  }
}

/** Helper for templates: true when the control should show as invalid. */
export function isInvalid(c: AbstractControl | null | undefined): boolean {
  return !!c && c.invalid && (c.touched || c.dirty);
}
