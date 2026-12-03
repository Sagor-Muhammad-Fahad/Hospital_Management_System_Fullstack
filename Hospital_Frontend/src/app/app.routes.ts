import { Routes } from '@angular/router';
import { HOSPITAL_BRAND } from './core/config/branding.config';
import { authGuard, guestGuard, roleGuard } from './core/guards/auth.guard';
import { Shell } from './layout/shell/shell';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'home',
  },
  {
    path: 'home',
    title: HOSPITAL_BRAND.fullName,
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    title: HOSPITAL_BRAND.pageTitle('Sign in'),
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    title: HOSPITAL_BRAND.pageTitle('Create account'),
    loadComponent: () => import('./features/auth/register/register').then((m) => m.Register),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        title: HOSPITAL_BRAND.pageTitle('Dashboard'),
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'profile',
        title: HOSPITAL_BRAND.pageTitle('My Profile'),
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
      },
      {
        path: 'patients',
        loadChildren: () => import('./features/patients/patients.routes').then((m) => m.PATIENTS_ROUTES),
      },
      {
        path: 'doctors',
        loadChildren: () => import('./features/doctors/doctors.routes').then((m) => m.DOCTORS_ROUTES),
      },
      {
        path: 'departments',
        loadChildren: () => import('./features/departments/departments.routes').then((m) => m.DEPARTMENTS_ROUTES),
      },
      {
        path: 'online-report',
        title: HOSPITAL_BRAND.pageTitle('Online Lab Reports'),
        loadComponent: () => import('./features/online-report/online-report').then((m) => m.OnlineReport),
      },
      {
        path: 'appointments',
        loadChildren: () => import('./features/appointments/appointments.routes').then((m) => m.APPOINTMENTS_ROUTES),
      },
      {
        path: 'medical-records',
        canActivate: [roleGuard],
        data: { roles: ['Admin', 'Doctor', 'Nurse', 'Pharmacist'] },
        loadChildren: () =>
          import('./features/medical-records/medical-records.routes').then((m) => m.MEDICAL_RECORDS_ROUTES),
      },
      {
        path: 'pharmacy',
        canActivate: [roleGuard],
        data: { roles: ['Admin', 'Pharmacist', 'Doctor'] },
        loadChildren: () => import('./features/pharmacy/pharmacy.routes').then((m) => m.PHARMACY_ROUTES),
      },
      {
        path: 'lab',
        canActivate: [roleGuard],
        data: { roles: ['Admin', 'LabTechnician', 'Doctor', 'Receptionist'] },
        loadChildren: () => import('./features/lab/lab.routes').then((m) => m.LAB_ROUTES),
      },
      {
        path: 'billing',
        canActivate: [roleGuard],
        data: { roles: ['Admin', 'Accountant', 'Receptionist'] },
        loadChildren: () => import('./features/billing/billing.routes').then((m) => m.BILLING_ROUTES),
      },
      {
        path: 'ward',
        canActivate: [roleGuard],
        data: { roles: ['Admin', 'Doctor', 'Receptionist', 'Nurse'] },
        loadChildren: () => import('./features/ward/ward.routes').then((m) => m.WARD_ROUTES),
      },
      {
        path: 'notifications',
        loadChildren: () => import('./features/notifications/notifications.routes').then((m) => m.NOTIFICATIONS_ROUTES),
      },
      {
        path: 'users',
        canActivate: [roleGuard],
        data: { roles: ['Admin'] },
        loadChildren: () => import('./features/users/users.routes').then((m) => m.USERS_ROUTES),
      },
      {
        path: 'audit-logs',
        canActivate: [roleGuard],
        data: { roles: ['Admin'] },
        loadChildren: () => import('./features/audit-logs/audit-logs.routes').then((m) => m.AUDIT_LOGS_ROUTES),
      },
      {
        path: 'forbidden',
        loadComponent: () => import('./features/errors/error-page').then((m) => m.ErrorPage),
        data: { code: 403 },
      },
      {
        path: '**',
        loadComponent: () => import('./features/errors/error-page').then((m) => m.ErrorPage),
        data: { code: 404 },
      },
    ],
  },
];
