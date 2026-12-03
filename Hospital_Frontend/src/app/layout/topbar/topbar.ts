import { DatePipe } from '@angular/common';
import { Component, DestroyRef, HostListener, OnInit, computed, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { interval, startWith, switchMap, catchError, of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/services/i18n.service';
import { ThemeService } from '../../core/services/theme.service';
import { initials } from '../../core/utils/helpers';
import { TranslatePipe, BnNumberPipe } from '../../shared/pipes/translate.pipe';
import { Notification, NotificationsService } from '../../features/notifications/notifications.service';

@Component({
  selector: 'app-topbar',
  imports: [RouterLink, FormsModule, DatePipe, TranslatePipe, BnNumberPipe],
  templateUrl: './topbar.html',
  styleUrl: './topbar.scss',
})
export class Topbar implements OnInit {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  readonly i18n = inject(I18nService);
  private notifSvc = inject(NotificationsService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly toggleSidebar = output<void>();

  readonly openMenu = signal<'user' | 'notif' | null>(null);
  readonly unread = signal(0);
  readonly notifications = signal<Notification[]>([]);
  readonly loadingNotifs = signal(false);
  search = '';

  readonly userInitials = computed(() => initials(this.auth.user()?.username));
  readonly greetingKey = computed(() => {
    const h = new Date().getHours();
    return h < 12 ? 'layout.goodMorning' : h < 17 ? 'layout.goodAfternoon' : 'layout.goodEvening';
  });

  ngOnInit(): void {
    // Poll unread count every 60 seconds; fire immediately on load
    interval(60_000)
      .pipe(
        startWith(0),
        switchMap(() =>
          this.notifSvc.getUnreadCount().pipe(catchError(() => of(0)))
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(count => this.unread.set(count));
  }

  toggle(menu: 'user' | 'notif', e: Event): void {
    e.stopPropagation();
    const next = this.openMenu() === menu ? null : menu;
    this.openMenu.set(next);
    if (next === 'notif') this.loadNotifications();
  }

  loadNotifications(): void {
    this.loadingNotifs.set(true);
    this.notifSvc.getAll().subscribe({
      next: n => {
        // Show latest 6 in the dropdown
        this.notifications.set(n.slice(0, 6));
        // Sync the badge with fresh data
        this.unread.set(n.filter(x => !x.isRead).length);
        this.loadingNotifs.set(false);
      },
      error: () => {
        this.notifications.set([]);
        this.loadingNotifs.set(false);
      },
    });
  }

  markAllRead(e: Event): void {
    e.stopPropagation();
    this.notifSvc.markAllRead().subscribe(() => {
      this.unread.set(0);
      this.notifications.update(l => l.map(n => ({ ...n, isRead: true })));
    });
  }

  openNotification(n: Notification): void {
    if (!n.isRead) {
      this.notifSvc.markRead(n.notificationId).subscribe(() => {
        this.unread.update(c => Math.max(0, c - 1));
        this.notifications.update(list =>
          list.map(x => x.notificationId === n.notificationId ? { ...x, isRead: true } : x)
        );
      });
    }
    this.openMenu.set(null);
    this.router.navigate(['/notifications']);
  }

  msg(n: Notification): string {
    return this.i18n.isBangla() && n.messageBangla ? n.messageBangla : n.message;
  }

  /** Icon per notification type */
  typeIcon(type?: string): string {
    switch (type?.toLowerCase()) {
      case 'appointmentreminder': return 'bi-calendar-check';
      case 'labresultready':     return 'bi-clipboard2-pulse';
      case 'paymentdue':         return 'bi-cash-coin';
      case 'prescriptionready':  return 'bi-capsule';
      case 'bedavailability':    return 'bi-hospital';
      default:                   return 'bi-bell-fill';
    }
  }

  doSearch(): void {
    const term = this.search.trim();
    if (!term) return;
    this.router.navigate(['/patients'], { queryParams: { q: term } });
  }

  logout(): void {
    this.openMenu.set(null);
    this.auth.logout();
  }

  @HostListener('document:click')
  closeMenus(): void {
    this.openMenu.set(null);
  }
}
