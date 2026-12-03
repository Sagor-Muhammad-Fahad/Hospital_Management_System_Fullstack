import { Component, inject, input } from '@angular/core';
import { I18nService } from '../../../core/services/i18n.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

/**
 * Empty state.  <app-empty-state icon="bi-people" [title]="'common.noData' | t" />
 * Projected content (e.g. a button) is shown below the text.
 */
@Component({
  selector: 'app-empty-state',
  imports: [TranslatePipe],
  template: `
    <div class="empty fade-in-up">
      <div class="empty-icon"><i class="bi" [class]="icon()"></i></div>
      <h3 class="empty-title">{{ title() ? i18n.translateText(title()) : ('common.noData' | t) }}</h3>
      <p class="empty-text">{{ text() ? i18n.translateText(text()) : ('common.noDataHint' | t) }}</p>
      <ng-content />
    </div>
  `,
  styles: `
    .empty { text-align: center; padding: 3rem 1rem; }
    .empty-icon { width: 76px; height: 76px; margin: 0 auto 1rem; border-radius: 24px; display: grid; place-items: center; font-size: 2rem; color: var(--hms-primary); background: var(--hms-gradient-soft); }
    .empty-title { font-size: 1.05rem; margin-bottom: .35rem; }
    .empty-text { color: var(--hms-text-muted); font-size: .9rem; margin-bottom: 1rem; }
  `,
})
export class EmptyState {
  readonly i18n = inject(I18nService);
  readonly icon = input<string>('bi-inbox');
  readonly title = input<string>('');
  readonly text = input<string>('');
}

export { EmptyState as EmptyStateComponent };
