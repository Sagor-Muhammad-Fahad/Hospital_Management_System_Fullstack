import { Component, HostListener, inject, input, output } from '@angular/core';
import { I18nService } from '../../../core/services/i18n.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

/**
 * Modal dialog (no Bootstrap JS needed).
 *
 *   <app-modal [open]="showForm()" [title]="'patients.add' | t" icon="bi-person-plus" size="lg" (closed)="showForm.set(false)">
 *     <form ...> body </form>
 *     <div modal-footer>
 *       <button class="btn btn-light" (click)="showForm.set(false)">{{ 'common.cancel' | t }}</button>
 *       <button class="btn btn-gradient" (click)="save()">{{ 'common.save' | t }}</button>
 *     </div>
 *   </app-modal>
 */
@Component({
  selector: 'app-modal',
  imports: [TranslatePipe],
  template: `
    @if (open()) {
      <div class="hms-modal-backdrop" (click)="backdropClose() && closed.emit()"></div>
      <div class="hms-modal-wrap" role="dialog" aria-modal="true" (click)="onWrapClick($event)">
        <div class="hms-modal hms-card" [class]="'size-' + size()">
          <div class="hms-modal-header">
            <h2 class="hms-modal-title">
              @if (icon()) {
                <span class="modal-icon"><i class="bi" [class]="icon()"></i></span>
              }
              {{ i18n.translateText(title()) }}
            </h2>
            <button type="button" class="btn btn-icon btn-soft-secondary" [attr.aria-label]="'common.close' | t" (click)="closed.emit()">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
          <div class="hms-modal-body">
            <ng-content />
          </div>
          <div class="hms-modal-footer">
            <ng-content select="[modal-footer]" />
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .hms-modal-backdrop { position: fixed; inset: 0; background: rgba(2, 6, 23, .55); backdrop-filter: blur(4px); z-index: 1050; animation: fade .2s ease; }
    .hms-modal-wrap { position: fixed; inset: 0; z-index: 1055; display: flex; align-items: flex-start; justify-content: center; padding: 4vh 1rem; overflow-y: auto; }
    .hms-modal { width: 100%; box-shadow: var(--hms-shadow-lg); animation: pop .25s cubic-bezier(.2,.9,.3,1.2); display: flex; flex-direction: column; max-height: 92vh; }
    .size-sm { max-width: 420px; } .size-md { max-width: 600px; } .size-lg { max-width: 860px; } .size-xl { max-width: 1140px; }
    .hms-modal-header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.1rem 1.4rem; border-bottom: 1px solid var(--hms-border); }
    .hms-modal-title { font-size: 1.15rem; margin: 0; display: flex; align-items: center; gap: .65rem; min-width: 0; }
    .modal-icon { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; color: #fff; background: var(--hms-gradient); font-size: 1rem; flex-shrink: 0; }
    .hms-modal-body { padding: 1.4rem; overflow-y: auto; }
    .hms-modal-footer { padding: 0 1.4rem; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: .5rem; }
    .hms-modal-footer:not(:empty) { padding: 1rem 1.4rem; border-top: 1px solid var(--hms-border); }
    @media (max-width: 575.98px) {
      .hms-modal-wrap { padding: 0.75rem 0.65rem; }
      .hms-modal-header { padding: 0.85rem 1rem; }
      .hms-modal-title { font-size: 1rem; }
      .hms-modal-body { padding: 1rem; }
      .hms-modal-footer:not(:empty) { padding: 0.85rem 1rem; }
    }
    @keyframes fade { from { opacity: 0 } to { opacity: 1 } }
    @keyframes pop { from { opacity: 0; transform: translateY(16px) scale(.97) } to { opacity: 1; transform: none } }
  `,
})
export class Modal {
  readonly i18n = inject(I18nService);
  readonly open = input<boolean>(false);
  readonly title = input<string>('');
  readonly icon = input<string>('');
  readonly size = input<'sm' | 'md' | 'lg' | 'xl'>('md');
  readonly backdropClose = input<boolean>(true);
  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.open()) this.closed.emit();
  }

  onWrapClick(e: MouseEvent): void {
    if (e.target === e.currentTarget && this.backdropClose()) this.closed.emit();
  }
}

export { Modal as ModalComponent };
