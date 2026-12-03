import { Component, HostListener, inject } from '@angular/core';
import { ConfirmService } from '../../../core/services/confirm.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

/** Renders the confirm dialog requested via ConfirmService. Placed once in App. */
@Component({
  selector: 'app-confirm-host',
  imports: [TranslatePipe],
  template: `
    @if (confirm.state(); as s) {
      <div class="cf-backdrop" (click)="confirm.close(false)"></div>
      <div class="cf-wrap" role="alertdialog" aria-modal="true">
        <div class="cf-box hms-card">
          <div class="cf-icon" [class.danger]="s.danger">
            <i class="bi" [class]="s.icon || (s.danger ? 'bi-exclamation-triangle' : 'bi-question-circle')"></i>
          </div>
          <h2 class="cf-title">{{ s.title || ('common.confirmTitle' | t) }}</h2>
          <p class="cf-msg">{{ s.message || ('common.confirmDelete' | t) }}</p>
          <div class="d-flex gap-2 justify-content-center">
            <button class="btn btn-light px-4" (click)="confirm.close(false)">{{ s.cancelText || ('common.cancel' | t) }}</button>
            <button class="btn px-4" [class.btn-danger]="s.danger" [class.btn-gradient]="!s.danger" (click)="confirm.close(true)" autofocus>
              {{ s.confirmText || (s.danger ? ('common.delete' | t) : ('common.confirm' | t)) }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .cf-backdrop { position: fixed; inset: 0; background: rgba(2,6,23,.55); backdrop-filter: blur(4px); z-index: 1990; animation: f .2s ease; }
    .cf-wrap { position: fixed; inset: 0; z-index: 1995; display: grid; place-items: center; padding: 1rem; pointer-events: none; }
    .cf-box { pointer-events: auto; max-width: 420px; width: 100%; padding: 2rem 1.75rem 1.5rem; text-align: center; box-shadow: var(--hms-shadow-lg); animation: p .25s cubic-bezier(.2,.9,.3,1.3); }
    .cf-icon { width: 68px; height: 68px; margin: 0 auto 1rem; border-radius: 50%; display: grid; place-items: center; font-size: 1.8rem; color: var(--hms-primary); background: rgba(var(--hms-primary-rgb), .12); }
    .cf-icon.danger { color: #ef4444; background: rgba(239,68,68,.12); animation: ring 1.4s ease-out infinite; }
    .cf-title { font-size: 1.2rem; margin-bottom: .5rem; }
    .cf-msg { color: var(--hms-text-muted); font-size: .92rem; margin-bottom: 1.5rem; }
    @keyframes f { from { opacity: 0 } }
    @keyframes p { from { opacity: 0; transform: scale(.9) } }
    @keyframes ring { 0% { box-shadow: 0 0 0 0 rgba(239,68,68,.35) } 100% { box-shadow: 0 0 0 14px rgba(239,68,68,0) } }
  `,
})
export class ConfirmHost {
  readonly confirm = inject(ConfirmService);

  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.confirm.state()) this.confirm.close(false);
  }
}
