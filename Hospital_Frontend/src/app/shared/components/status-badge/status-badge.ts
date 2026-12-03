import { Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../../../core/services/i18n.service';

type BadgeColor = 'primary' | 'success' | 'danger' | 'warning' | 'info' | 'secondary' | 'purple';

/** Known status words -> color. Matching is case/space-insensitive. */
const COLOR_MAP: Record<string, BadgeColor> = {
  active: 'success', completed: 'success', complete: 'success', paid: 'success', confirmed: 'success',
  available: 'success', dispensed: 'success', verified: 'success', delivered: 'success', discharged: 'secondary',
  normal: 'success', approved: 'success', done: 'success', read: 'secondary',
  pending: 'warning', waiting: 'warning', scheduled: 'info', booked: 'info', partial: 'warning',
  partiallypaid: 'warning', processing: 'info', inprogress: 'info', inconsultation: 'info', called: 'info',
  occupied: 'danger', admitted: 'purple', reserved: 'purple', maintenance: 'secondary', transferred: 'purple',
  cancelled: 'danger', canceled: 'danger', rejected: 'danger', inactive: 'secondary', unpaid: 'danger',
  overdue: 'danger', failed: 'danger', abnormal: 'danger', critical: 'danger', noshow: 'secondary',
  expired: 'danger', lowstock: 'warning', outofstock: 'danger', refunded: 'secondary', skipped: 'secondary',
  unread: 'primary', high: 'danger', medium: 'warning', low: 'info', urgent: 'danger', emergency: 'danger',
};

/** Known status words -> translation key (falls back to the raw text). */
const LABEL_MAP: Record<string, string> = {
  active: 'common.active', inactive: 'common.inactive', pending: 'common.pending', completed: 'common.completed',
  cancelled: 'common.cancelled', canceled: 'common.cancelled', confirmed: 'common.confirmed',
  scheduled: 'common.scheduled', inprogress: 'common.inProgress', paid: 'common.paid', unpaid: 'common.unpaid',
  partial: 'common.partial', partiallypaid: 'common.partial',
};

/**
 * Colored status pill.
 *   <app-status-badge [status]="bill.status" />
 *   <app-status-badge [status]="'Occupied'" [label]="'ward.occupied' | t" color="danger" />
 */
@Component({
  selector: 'app-status-badge',
  template: `<span class="badge badge-dot" [class]="'badge-soft-' + resolvedColor()">{{ text() }}</span>`,
})
export class StatusBadge {
  private i18n = inject(I18nService);

  readonly status = input<string | number | boolean | null | undefined>('');
  /** Optional context (appointment, bed, admission, prescription, etc.) */
  readonly context = input<string>('');
  /** Optional explicit label (already translated) */
  readonly label = input<string>('');
  /** Optional explicit color */
  readonly color = input<BadgeColor | ''>('');

  private readonly norm = computed(() => String(this.status() ?? '').toLowerCase().replace(/[\s_-]/g, ''));

  readonly resolvedColor = computed<BadgeColor>(() => {
    if (this.color()) return this.color() as BadgeColor;
    const s = this.status();
    if (s === true) return 'success';
    if (s === false) return 'secondary';
    return COLOR_MAP[this.norm()] ?? 'primary';
  });

  readonly text = computed(() => {
    this.i18n.lang(); // re-evaluate on language change
    if (this.label()) return this.i18n.translateText(this.label());
    const s = this.status();
    if (s === true) return this.i18n.t('common.active');
    if (s === false) return this.i18n.t('common.inactive');
    const key = LABEL_MAP[this.norm()];
    if (key) return this.i18n.t(key);
    // "InProgress" -> "In Progress"
    const spaced = String(s ?? '').replace(/([a-z])([A-Z])/g, '$1 $2');
    return this.i18n.translateText(spaced);
  });
}

export { StatusBadge as StatusBadgeComponent };
