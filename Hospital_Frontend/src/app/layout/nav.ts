import { AppRole } from '../core/models/auth.models';

export interface NavItem {
  labelKey: string;
  icon: string;
  route: string;
  /** Empty = everyone who is logged in */
  roles?: AppRole[];
  exact?: boolean;
}

export interface NavSection {
  titleKey: string;
  items: NavItem[];
}

/**
 * Sidebar navigation. Roles mirror the backend `[Authorize(Roles = ...)]`
 * attributes so users only see what they can actually use.
 */
export const NAV_SECTIONS: NavSection[] = [
  {
    titleKey: 'nav.sectionMain',
    items: [
      { labelKey: 'nav.dashboard', icon: 'bi-grid-1x2', route: '/dashboard', exact: true },
      { labelKey: 'nav.notifications', icon: 'bi-bell', route: '/notifications' },
    ],
  },
  {
    titleKey: 'nav.sectionClinical',
    items: [
      { labelKey: 'nav.bookAppointment', icon: 'bi-calendar2-plus', route: '/appointments/new', roles: ['Admin', 'Doctor', 'Receptionist', 'Patient', 'User'], exact: true },
      { labelKey: 'nav.newPatient', icon: 'bi-person-plus', route: '/patients/new', roles: ['Admin', 'Doctor', 'Receptionist', 'Patient', 'User'], exact: true },
      { labelKey: 'nav.appointments', icon: 'bi-calendar2-check', route: '/appointments', roles: ['Admin', 'Doctor', 'Receptionist', 'Nurse'], exact: true },
      { labelKey: 'nav.patients', icon: 'bi-people', route: '/patients', roles: ['Admin', 'Doctor', 'Receptionist', 'Nurse'], exact: true },
      { labelKey: 'nav.doctors', icon: 'bi-person-badge', route: '/doctors' },
      { labelKey: 'nav.departments', icon: 'bi-building', route: '/departments' },
      { labelKey: 'nav.onlineReport', icon: 'bi-file-earmark-check', route: '/online-report' },
      { labelKey: 'nav.medicalRecords', icon: 'bi-file-earmark-medical', route: '/medical-records', roles: ['Admin', 'Doctor', 'Nurse', 'Pharmacist'] },
    ],
  },
  {
    titleKey: 'nav.sectionOperations',
    items: [
      { labelKey: 'nav.pharmacy', icon: 'bi-capsule', route: '/pharmacy', roles: ['Admin', 'Pharmacist', 'Doctor'] },
      { labelKey: 'nav.lab', icon: 'bi-eyedropper', route: '/lab', roles: ['Admin', 'LabTechnician', 'Doctor', 'Receptionist'] },
      { labelKey: 'nav.billing', icon: 'bi-receipt', route: '/billing', roles: ['Admin', 'Accountant', 'Receptionist'] },
      { labelKey: 'nav.ward', icon: 'bi-hospital', route: '/ward', roles: ['Admin', 'Doctor', 'Receptionist', 'Nurse'] },
    ],
  },
  {
    titleKey: 'nav.sectionAdmin',
    items: [
      { labelKey: 'nav.users', icon: 'bi-shield-lock', route: '/users', roles: ['Admin'] },
      { labelKey: 'nav.auditLogs', icon: 'bi-journal-text', route: '/audit-logs', roles: ['Admin'] },
    ],
  },
];
