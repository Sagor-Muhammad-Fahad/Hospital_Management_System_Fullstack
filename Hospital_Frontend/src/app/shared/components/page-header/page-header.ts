import { Component, inject, input } from '@angular/core';
import { I18nService } from '../../../core/services/i18n.service';

/**
 * Standard page header.
 *   <app-page-header [title]="'patients.title' | t" [subtitle]="'patients.subtitle' | t" icon="bi-people">
 *     <button class="btn btn-gradient">...</button>   <!-- projected into actions area -->
 *   </app-page-header>
 */
@Component({
  selector: 'app-page-header',
  template: `
    <header class="page-header fade-in-up">
      <div>
        <h1 class="page-title">
          @if (icon()) {
            <span class="page-icon"><i class="bi" [class]="icon()"></i></span>
          }
          <span>{{ i18n.translateText(title()) }}</span>
        </h1>
        @if (subtitle()) {
          <p class="page-subtitle">{{ i18n.translateText(subtitle()) }}</p>
        }
      </div>
      <div class="page-actions">
        <ng-content />
      </div>
    </header>
  `,
})
export class PageHeader {
  readonly i18n = inject(I18nService);
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly icon = input<string>('');
}
export { PageHeader as PageHeaderComponent };
