import { Routes } from '@angular/router';

export const WARD_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./ward-list/ward-list').then((m) => m.WardList),
  },
  {
    path: 'beds',
    loadComponent: () => import('./bed-list/bed-list').then((m) => m.BedList),
  },
  {
    path: 'admissions',
    loadComponent: () => import('./admission-list/admission-list').then((m) => m.AdmissionList),
  },
];
