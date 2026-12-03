import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/services/theme.service';
import { I18nService } from './core/services/i18n.service';
import { ToastHost } from './shared/components/toast-host/toast-host';
import { ConfirmHost } from './shared/components/confirm-host/confirm-host';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastHost, ConfirmHost],
  template: `
    <router-outlet />
    <app-toast-host />
    <app-confirm-host />
  `,
})
export class App {
  // instantiate early so theme & language are applied on boot
  private theme = inject(ThemeService);
  private i18n = inject(I18nService);
}
