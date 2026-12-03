import { Injectable, signal } from '@angular/core';
import { Observable, from } from 'rxjs';

export interface ConfirmOptions {
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  /** red confirm button + warning icon (default true) */
  danger?: boolean;
  icon?: string;
}

interface ConfirmState extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

/**
 * Promise-based confirm dialog. Rendered by <app-confirm-host>.
 *
 *   if (await this.confirm.ask({ message: this.i18n.t('common.confirmDelete') })) { ... }
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly state = signal<ConfirmState | null>(null);

  ask(options: ConfirmOptions = {}): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      this.state.set(Object.assign({ danger: true }, options, { resolve }));
    });
  }

  /** Shortcut for the standard delete confirmation. */
  delete(message?: string): Promise<boolean> {
    return this.ask({ message, icon: 'bi-trash3' });
  }

  /** Observable-based confirm method. */
  confirm(message?: string): Observable<boolean> {
    return from(this.delete(message));
  }

  close(result: boolean): void {
    const s = this.state();
    this.state.set(null);
    s?.resolve(result);
  }
}
