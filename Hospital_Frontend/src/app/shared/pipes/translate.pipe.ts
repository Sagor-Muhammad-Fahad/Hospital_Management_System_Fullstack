import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from '../../core/services/i18n.service';

/**
 * Translation pipe.  {{ 'nav.dashboard' | t }}
 * Impure so it re-evaluates instantly when the language changes.
 */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private i18n = inject(I18nService);

  transform(key: string, params?: Record<string, string | number | null | undefined>): string {
    return this.i18n.t(key, params);
  }
}

/** Converts digits to Bangla digits when Bangla is active.  {{ 25 | bnNum }} */
@Pipe({ name: 'bnNum', pure: false })
export class BnNumberPipe implements PipeTransform {
  private i18n = inject(I18nService);

  transform(value: string | number | null | undefined): string {
    return this.i18n.num(value);
  }
}
