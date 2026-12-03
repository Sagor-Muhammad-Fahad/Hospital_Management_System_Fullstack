import { Routes } from '@angular/router';

export const PHARMACY_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'medicines',
    pathMatch: 'full',
  },
  {
    path: 'medicines',
    loadComponent: () => import('./medicine-list/medicine-list').then((m) => m.MedicineList),
  },
  {
    path: 'prescriptions',
    loadComponent: () => import('./prescription-list/prescription-list').then((m) => m.PrescriptionList),
  },
];
