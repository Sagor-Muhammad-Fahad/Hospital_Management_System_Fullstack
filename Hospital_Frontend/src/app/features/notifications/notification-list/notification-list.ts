import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PaginatePipe, Pagination } from '../../../shared/components/pagination/pagination';
import { Notification, NotificationsService } from '../notifications.service';

@Component({
  selector: 'app-notification-list',
  standalone: true,
  imports: [CommonModule, DatePipe, PageHeader, Pagination, PaginatePipe, Loader, EmptyState],
  template: `
    <app-page-header title="Notifications" subtitle="View your system notifications" icon="bi-bell">
      @if (unreadCount() > 0) {
        <button class="btn btn-outline-primary d-flex align-items-center gap-2" (click)="markAll()">
          <i class="bi bi-check2-all"></i><span>Mark All Read</span>
        </button>
      }
    </app-page-header>

    <!-- Unread summary banner -->
    @if (unreadCount() > 0) {
      <div class="alert alert-info d-flex align-items-center gap-2 mb-4 rounded-3">
        <i class="bi bi-bell-fill fs-5"></i>
        <span>You have <strong>{{ unreadCount() }}</strong> unread notification(s).</span>
      </div>
    }

    <!-- Filter tabs -->
    <div class="hms-card mb-4 p-3">
      <div class="btn-group btn-group-sm" role="group">
        <button type="button" class="btn"
          [class.btn-primary]="!unreadOnly()"
          [class.btn-outline-secondary]="unreadOnly()"
          (click)="setFilter(false)">All ({{ notifications().length }})</button>
        <button type="button" class="btn"
          [class.btn-primary]="unreadOnly()"
          [class.btn-outline-secondary]="!unreadOnly()"
          (click)="setFilter(true)">
          Unread ({{ unreadCount() }})
        </button>
      </div>
    </div>

    <div class="hms-card">
      @if (loading()) {
        <app-loader [rows]="5" />
      } @else if (!filtered().length) {
        <app-empty-state icon="bi-bell-slash" title="No notifications"
          [text]="emptyText()" />
      } @else {
        <div class="list-group list-group-flush">
          @for (n of filtered() | paginate: page() : pageSize; track n.notificationId) {
            <div class="list-group-item px-4 py-3 d-flex align-items-start gap-3"
                 [class.bg-primary-subtle]="!n.isRead">
              <!-- Icon based on type -->
              <div class="notif-icon mt-1 flex-shrink-0"
                   [class.notif-icon--unread]="!n.isRead">
                <i class="bi fs-5" [ngClass]="typeIcon(n.type)"></i>
              </div>

              <div class="flex-grow-1 min-w-0">
                <div class="fw-semibold" [class.text-primary]="!n.isRead">{{ n.title }}</div>
                <div class="text-muted small mt-1">{{ n.message }}</div>
                <div class="d-flex align-items-center gap-2 mt-1">
                  <small class="text-muted">
                    <i class="bi bi-clock me-1"></i>{{ n.createdAt | date:'medium' }}
                  </small>
                  @if (!n.isRead) {
                    <span class="badge bg-primary rounded-pill" style="font-size:0.65rem">New</span>
                  }
                  @if (n.type) {
                    <span class="badge bg-secondary-subtle text-secondary rounded-pill" style="font-size:0.65rem">
                      {{ typeLabel(n.type) }}
                    </span>
                  }
                </div>
              </div>

              <div class="d-flex gap-1 flex-shrink-0">
                @if (!n.isRead) {
                  <button class="btn btn-icon btn-sm btn-soft-primary" (click)="markRead(n)" title="Mark as Read">
                    <i class="bi bi-check2"></i>
                  </button>
                }
                <button class="btn btn-icon btn-sm btn-soft-danger" (click)="onDelete(n)" title="Delete">
                  <i class="bi bi-trash3"></i>
                </button>
              </div>
            </div>
          }
        </div>
        <div class="p-3">
          <app-pagination [total]="filtered().length" [pageSize]="pageSize" [(page)]="page" />
        </div>
      }
    </div>
  `,
  styles: [`
    .notif-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: grid;
      place-items: center;
      background: rgba(100,116,139,0.12);
      color: var(--hms-text-muted);
      flex-shrink: 0;
    }
    .notif-icon--unread {
      background: rgba(var(--hms-primary-rgb), 0.14);
      color: var(--hms-primary);
    }
  `],
})
export class NotificationList implements OnInit {
  private svc = inject(NotificationsService);
  private toast = inject(ToastService);

  notifications = signal<Notification[]>([]);
  loading = signal(true);
  unreadOnly = signal(false);
  page = signal(1);
  pageSize = 15;

  unreadCount = computed(() => this.notifications().filter(n => !n.isRead).length);
  filtered = computed(() => {
    const uo = this.unreadOnly();
    return this.notifications().filter(n => !uo || !n.isRead);
  });
  emptyText = computed(() =>
    this.unreadOnly() ? 'No unread notifications.' : "You're all caught up!"
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.svc.getAll().subscribe({
      next: n => { this.notifications.set(n); this.loading.set(false); },
      error: e => { this.toast.apiError(e); this.loading.set(false); },
    });
  }

  setFilter(unreadOnly: boolean): void {
    this.unreadOnly.set(unreadOnly);
    this.page.set(1);
  }

  markRead(n: Notification): void {
    this.svc.markRead(n.notificationId).subscribe({
      next: () => {
        this.notifications.update(ns =>
          ns.map(x => x.notificationId === n.notificationId ? { ...x, isRead: true } : x)
        );
      },
      error: e => this.toast.apiError(e),
    });
  }

  markAll(): void {
    this.svc.markAllRead().subscribe({
      next: () => {
        this.notifications.update(ns => ns.map(n => ({ ...n, isRead: true })));
        this.toast.success('All notifications marked as read.');
      },
      error: e => this.toast.apiError(e),
    });
  }

  onDelete(n: Notification): void {
    this.svc.delete(n.notificationId).subscribe({
      next: () => {
        this.notifications.update(ns => ns.filter(x => x.notificationId !== n.notificationId));
        this.toast.success('Notification deleted.');
      },
      error: e => this.toast.apiError(e),
    });
  }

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

  typeLabel(type?: string): string {
    switch (type?.toLowerCase()) {
      case 'appointmentreminder': return 'Appointment';
      case 'labresultready':     return 'Lab Result';
      case 'paymentdue':         return 'Payment';
      case 'prescriptionready':  return 'Prescription';
      case 'bedavailability':    return 'Bed';
      default:                   return 'General';
    }
  }
}
