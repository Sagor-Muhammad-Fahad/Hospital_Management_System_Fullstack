import { Routes } from '@angular/router';
import { HOSPITAL_BRAND } from '../../core/config/branding.config';
import { roleGuard } from '../../core/guards/auth.guard';

export const PATIENTS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Doctor', 'Receptionist', 'Nurse'] },
    title: HOSPITAL_BRAND.pageTitle('Patient List'),
    loadComponent: () => import('./patient-list/patient-list').then((m) => m.PatientList),
  },
  {
    path: 'new',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Doctor', 'Receptionist', 'Patient', 'User'] },
    title: HOSPITAL_BRAND.pageTitle('New Patient Registration'),
    loadComponent: () => import('./patient-create/patient-create').then((m) => m.PatientCreate),
  },
  {
    path: ':id',
    canActivate: [roleGuard],
    data: { roles: ['Admin', 'Doctor', 'Receptionist', 'Nurse'] },
    title: HOSPITAL_BRAND.pageTitle('Patient Details'),
    loadComponent: () => import('./patient-detail/patient-detail').then((m) => m.PatientDetail),
  },
];
