import { Routes } from '@angular/router';

export const LAB_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./lab-test-list/lab-test-list').then((m) => m.LabTestList),
  },
  {
    path: 'orders',
    loadComponent: () => import('./lab-order-list/lab-order-list').then((m) => m.LabOrderList),
  },
  {
    path: 'orders/:id',
    loadComponent: () => import('./lab-order-detail/lab-order-detail').then((m) => m.LabOrderDetail),
  },
];
