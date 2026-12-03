import { Component, inject, input } from '@angular/core';
import { I18nService } from '../../../core/services/i18n.service';

export type StatColor = 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'purple';

/**
 * KPI card.
 *   <app-stat-card [label]="'dashboard.totalPatients' | t" [value]="120" icon="bi-people" color="primary" />
 */
@Component({
  selector: 'app-stat-card',
  template: `
    <div class="stat-card hms-card hoverable" [attr.data-color]="color()">
      <div class="stat-body">
        <div class="stat-text">
          <span class="stat-label">{{ i18n.translateText(label()) }}</span>
          @if (loading()) {
            <span class="skeleton d-block mt-2" style="height: 30px; width: 90px"></span>
          } @else {
            <span class="stat-value">{{ i18n.translateText(value()) }}</span>
          }
          @if (hint()) {
            <span class="stat-hint">
              @if (trend() === 'up') {
                <i class="bi bi-arrow-up-right text-success"></i>
              } @else if (trend() === 'down') {
                <i class="bi bi-arrow-down-right text-danger"></i>
              }
              {{ i18n.translateText(hint()) }}
            </span>
          }
        </div>
        <div class="stat-icon"><i class="bi" [class]="icon()"></i></div>
      </div>
      <div class="stat-glow"></div>
    </div>
  `,
  styles: `
    :host { display: block; height: 100%; }
    .stat-card { position: relative; overflow: hidden; height: 100%; padding: 1.25rem; }
    .stat-body { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; position: relative; z-index: 1; }
    .stat-text { display: flex; flex-direction: column; min-width: 0; }
    .stat-label { font-size: .82rem; color: var(--hms-text-muted); font-weight: 500; }
    .stat-value { font-family: 'Outfit', 'Hind Siliguri', sans-serif; font-size: clamp(1.35rem, 2.8vw, 1.85rem); font-weight: 700; line-height: 1.2; margin-top: .35rem; color: var(--hms-text); overflow-wrap: anywhere; }
    .stat-hint { font-size: .78rem; color: var(--hms-text-muted); margin-top: .35rem; }
    .stat-icon { width: 52px; height: 52px; border-radius: 16px; display: grid; place-items: center; font-size: 1.4rem; color: #fff; flex-shrink: 0; background: var(--c-grad); box-shadow: 0 10px 24px -10px var(--c-shadow); transition: transform .3s ease; }
    @media (max-width: 575.98px) {
      .stat-card { padding: 1rem; }
      .stat-icon { width: 44px; height: 44px; border-radius: 12px; font-size: 1.2rem; }
    }
    .stat-card:hover .stat-icon { transform: rotate(-8deg) scale(1.06); }
    .stat-glow { position: absolute; right: -40px; bottom: -60px; width: 160px; height: 160px; border-radius: 50%; background: var(--c-grad); opacity: .08; filter: blur(4px); }
    [data-color='primary'] { --c-grad: linear-gradient(135deg, #14b8a6, #0ea5e9); --c-shadow: rgba(20,184,166,.8); }
    [data-color='info'] { --c-grad: linear-gradient(135deg, #3b82f6, #6366f1); --c-shadow: rgba(59,130,246,.8); }
    [data-color='success'] { --c-grad: linear-gradient(135deg, #22c55e, #10b981); --c-shadow: rgba(34,197,94,.8); }
    [data-color='warning'] { --c-grad: linear-gradient(135deg, #f59e0b, #f97316); --c-shadow: rgba(245,158,11,.8); }
    [data-color='danger'] { --c-grad: linear-gradient(135deg, #ef4444, #ec4899); --c-shadow: rgba(239,68,68,.8); }
    [data-color='purple'] { --c-grad: linear-gradient(135deg, #8b5cf6, #d946ef); --c-shadow: rgba(139,92,246,.8); }
  `,
})
export class StatCard {
  readonly i18n = inject(I18nService);
  readonly label = input.required<string>();
  readonly value = input<string | number | null>('');
  readonly icon = input<string>('bi-graph-up');
  readonly color = input<StatColor>('primary');
  readonly hint = input<string>('');
  readonly trend = input<'up' | 'down' | ''>('');
  readonly loading = input<boolean>(false);
}
