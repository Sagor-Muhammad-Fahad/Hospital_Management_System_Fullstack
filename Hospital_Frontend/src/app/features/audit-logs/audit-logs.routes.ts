import { Routes } from '@angular/router';

export const AUDIT_LOGS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./audit-log-list/audit-log-list').then((m) => m.AuditLogList),
  },
];
