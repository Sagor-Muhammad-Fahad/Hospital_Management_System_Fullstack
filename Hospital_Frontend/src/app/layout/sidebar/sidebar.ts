import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { HOSPITAL_BRAND } from '../../core/config/branding.config';
import { AuthService } from '../../core/services/auth.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { NAV_SECTIONS } from '../nav';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
  host: { '[class.collapsed]': 'collapsed()', '[class.mobile-open]': 'mobileOpen()' },
})
export class Sidebar {
  private auth = inject(AuthService);

  readonly brand = HOSPITAL_BRAND;
  readonly collapsed = input(false);
  readonly mobileOpen = input(false);
  readonly navigate = output<void>();

  readonly sections = computed(() => {
    this.auth.roles();
    return NAV_SECTIONS.map((s) =>
      Object.assign({}, s, {
        items: s.items.filter((i) => !i.roles?.length || this.auth.hasRole(...i.roles)),
      }),
    ).filter((s) => s.items.length);
  });
}
