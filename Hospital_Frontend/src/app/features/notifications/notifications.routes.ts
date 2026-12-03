import { Routes } from '@angular/router';

export const NOTIFICATIONS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./notification-list/notification-list').then((m) => m.NotificationList),
  },
];
