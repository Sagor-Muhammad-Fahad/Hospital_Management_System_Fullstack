import { Routes } from '@angular/router';
import { HOSPITAL_BRAND } from '../../core/config/branding.config';
import { roleGuard } from '../../core/guards/auth.guard';

export const APPOINTMENTS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Doctor', 'Receptionist', 'Nurse'] },
    title: HOSPITAL_BRAND.pageTitle('Appointment List'),
    loadComponent: () => import('./appointment-list/appointment-list').then((m) => m.AppointmentList),
  },
  {
    path: 'new',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Doctor', 'Receptionist', 'Patient', 'User'] },
    title: HOSPITAL_BRAND.pageTitle('Book an Appointment'),
    loadComponent: () => import('./appointment-book/appointment-book').then((m) => m.AppointmentBook),
  },
  {
    path: ':id',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Doctor', 'Receptionist', 'Nurse'] },
    title: HOSPITAL_BRAND.pageTitle('Appointment Details'),
    loadComponent: () => import('./appointment-detail/appointment-detail').then((m) => m.AppointmentDetail),
  },
];
