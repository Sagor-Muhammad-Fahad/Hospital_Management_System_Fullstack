import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';

/** Renders global toasts. Placed once in the root App component. */
@Component({
  selector: 'app-toast-host',
  template: `
    <div class="toast-stack" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="hms-toast" [attr.data-type]="t.type" role="status">
          <div class="toast-icon">
            <i class="bi"
               [class.bi-check-circle-fill]="t.type === 'success'"
               [class.bi-x-circle-fill]="t.type === 'error'"
               [class.bi-exclamation-triangle-fill]="t.type === 'warning'"
               [class.bi-info-circle-fill]="t.type === 'info'"></i>
          </div>
          <div class="toast-content">
            @if (t.title) { <strong class="d-block">{{ t.title }}</strong> }
            <span>{{ t.message }}</span>
          </div>
          <button class="toast-close" (click)="toast.dismiss(t.id)" aria-label="Close"><i class="bi bi-x"></i></button>
          <div class="toast-progress"></div>
        </div>
      }
    </div>
  `,
  styles: `
    .toast-stack { position: fixed; top: 1rem; right: 1rem; z-index: 2000; display: flex; flex-direction: column; gap: .6rem; width: min(380px, calc(100vw - 2rem)); }
    .hms-toast { position: relative; overflow: hidden; display: flex; gap: .75rem; align-items: flex-start; padding: .9rem 1rem; border-radius: 14px; background: var(--hms-surface-glass); backdrop-filter: blur(14px); border: 1px solid var(--hms-border); box-shadow: var(--hms-shadow-lg); animation: slideIn .35s cubic-bezier(.2,.9,.3,1.2); font-size: .9rem; }
    .toast-icon { font-size: 1.25rem; line-height: 1; color: var(--c); }
    .toast-content { flex: 1; color: var(--hms-text); padding-top: 1px; }
    .toast-close { border: none; background: none; color: var(--hms-text-muted); font-size: 1.2rem; line-height: 1; padding: 0; }
    .toast-progress { position: absolute; left: 0; bottom: 0; height: 3px; width: 100%; background: var(--c); transform-origin: left; animation: shrink 4s linear forwards; opacity: .7; }
    [data-type='error'] .toast-progress { animation-duration: 6s; }
    [data-type='success'] { --c: #16a34a; } [data-type='error'] { --c: #ef4444; } [data-type='warning'] { --c: #f59e0b; } [data-type='info'] { --c: #3b82f6; }
    .hms-toast::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--c); }
    @keyframes slideIn { from { opacity: 0; transform: translateX(40px) } to { opacity: 1; transform: none } }
    @keyframes shrink { from { transform: scaleX(1) } to { transform: scaleX(0) } }
  `,
})
export class ToastHost {
  readonly toast = inject(ToastService);
}
