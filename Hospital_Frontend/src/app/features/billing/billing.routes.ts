import { Routes } from '@angular/router';

export const BILLING_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./billing-list/billing-list').then((m) => m.BillingList),
  },
  {
    path: ':id',
    loadComponent: () => import('./billing-detail/billing-detail').then((m) => m.BillingDetail),
  },
];
