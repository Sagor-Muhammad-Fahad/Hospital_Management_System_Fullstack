import { Routes } from '@angular/router';

export const DOCTORS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./doctor-list/doctor-list').then((m) => m.DoctorList),
  },
  {
    path: ':id',
    loadComponent: () => import('./doctor-detail/doctor-detail').then((m) => m.DoctorDetail),
  },
];
