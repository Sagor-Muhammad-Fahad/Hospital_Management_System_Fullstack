import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { extractApiError } from '../utils/error.util';
import { I18nService } from './i18n.service';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
  title?: string;
}

/**
 * Global toast notifications. Rendered by <app-toast-host> in the root component.
 *
 *   toast.success(i18n.t('common.saved'))
 *   error: (e) => toast.apiError(e)
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private i18n = inject(I18nService);
  private seq = 0;
  readonly toasts = signal<Toast[]>([]);

  success(message: string, title?: string): void {
    this.show('success', message, title);
  }

  error(message: string, title?: string): void {
    this.show('error', message, title, 6000);
  }

  warning(message: string, title?: string): void {
    this.show('warning', message, title);
  }

  info(message: string, title?: string): void {
    this.show('info', message, title);
  }

  /** Shows the best possible message for an HTTP error. */
  apiError(err: unknown, fallbackKey = 'common.errorGeneric'): void {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) return this.error(this.i18n.t('common.networkError'));
      if (err.status === 403) return this.error(this.i18n.t('auth.forbidden'));
      if (err.status === 401) return; // handled by interceptor
    }
    this.error(extractApiError(err) ?? this.i18n.t(fallbackKey));
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private show(type: ToastType, message: string, title?: string, duration = 4000): void {
    const id = ++this.seq;
    this.toasts.update((list) => [...list, { id, type, message, title }].slice(-5));
    setTimeout(() => this.dismiss(id), duration);
  }
}
