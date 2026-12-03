import { Routes } from '@angular/router';

export const MEDICAL_RECORDS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./medical-record-list/medical-record-list').then((m) => m.MedicalRecordList),
  },
  {
    path: ':id',
    loadComponent: () => import('./medical-record-detail/medical-record-detail').then((m) => m.MedicalRecordDetail),
  },
];
