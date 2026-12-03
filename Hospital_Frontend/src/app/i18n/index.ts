import { mergeBundles, I18nBundle } from './i18n.types';
import { COMMON_I18N } from './common.i18n';
import { PATIENTS_I18N } from '../features/patients/patients.i18n';
import { DOCTORS_I18N } from '../features/doctors/doctors.i18n';
import { DEPARTMENTS_I18N } from '../features/departments/departments.i18n';
import { APPOINTMENTS_I18N } from '../features/appointments/appointments.i18n';
import { MEDICAL_RECORDS_I18N } from '../features/medical-records/medical-records.i18n';
import { PHARMACY_I18N } from '../features/pharmacy/pharmacy.i18n';
import { LAB_I18N } from '../features/lab/lab.i18n';
import { BILLING_I18N } from '../features/billing/billing.i18n';
import { WARD_I18N } from '../features/ward/ward.i18n';
import { NOTIFICATIONS_I18N } from '../features/notifications/notifications.i18n';
import { USERS_I18N } from '../features/users/users.i18n';
import { AUDIT_LOGS_I18N } from '../features/audit-logs/audit-logs.i18n';

/** All translations, merged. Each feature owns its own `*.i18n.ts` file. */
export const ALL_TRANSLATIONS: I18nBundle = mergeBundles(
  COMMON_I18N,
  PATIENTS_I18N,
  DOCTORS_I18N,
  DEPARTMENTS_I18N,
  APPOINTMENTS_I18N,
  MEDICAL_RECORDS_I18N,
  PHARMACY_I18N,
  LAB_I18N,
  BILLING_I18N,
  WARD_I18N,
  NOTIFICATIONS_I18N,
  USERS_I18N,
  AUDIT_LOGS_I18N,
);
