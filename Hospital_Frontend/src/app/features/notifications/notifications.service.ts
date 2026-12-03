import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../core/services/api.service';

export interface Notification {
  notificationId: number;
  userId?: number;
  title: string;
  message: string;
  messageBangla?: string;
  type?: string;
  channel?: string;
  isRead: boolean;
  sentAt?: string;
  createdAt: string;
  referenceId?: number;
  referenceType?: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private api = inject(ApiService);

  /** GET /api/notification — all notifications for the current user */
  getAll(): Observable<Notification[]> {
    return this.api.get<Notification[]>('notification').pipe(
      map(res => (Array.isArray(res) ? res : []))
    );
  }

  /** GET /api/notification?unreadOnly=true */
  getUnread(): Observable<Notification[]> {
    return this.api.get<Notification[]>('notification', { unreadOnly: true }).pipe(
      map(res => (Array.isArray(res) ? res : []))
    );
  }

  /** GET /api/notification/unread-count → { unreadCount: number } */
  getUnreadCount(): Observable<number> {
    return this.api
      .get<{ unreadCount: number }>('notification/unread-count')
      .pipe(map(res => res?.unreadCount ?? 0));
  }

  /** PUT /api/notification/{id}/read */
  markRead(id: number): Observable<unknown> {
    return this.api.put(`notification/${id}/read`, {});
  }

  /** PUT /api/notification/read-all */
  markAllRead(): Observable<unknown> {
    return this.api.put('notification/read-all', {});
  }

  /** DELETE /api/notification/{id} */
  delete(id: number): Observable<unknown> {
    return this.api.delete(`notification/${id}`);
  }
}
