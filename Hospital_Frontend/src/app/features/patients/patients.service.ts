import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/services/api.service';

export interface Patient {
  patientId: number;
  userId?: number | null;
  patientCode: string;
  firstName: string;
  lastName: string;
  firstNameBangla?: string | null;
  lastNameBangla?: string | null;
  dateOfBirth: string;
  gender: number | string;
  bloodGroup?: number | string | null;
  nidNumber?: string | null;
  birthCertificateNumber?: string | null;
  religion?: string | null;
  maritalStatus?: string | null;
  occupation?: string | null;
  phoneNumber: string;
  alternatePhoneNumber?: string | null;
  email?: string | null;
  presentDivision: number | string;
  presentDistrict: string;
  presentUpazila: string;
  presentAddressLine: string;
  permanentDivision?: number | string | null;
  permanentDistrict?: string | null;
  permanentUpazila?: string | null;
  permanentAddressLine?: string | null;
  guardianName?: string | null;
  guardianRelation?: string | null;
  guardianPhone?: string | null;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  allergies?: string | null;
  chronicConditions?: string | null;
  registeredAt?: string;
  isActive?: boolean;
}

export interface CreatePatientDto {
  userId?: number | null;
  patientCode: string;
  firstName: string;
  lastName: string;
  firstNameBangla?: string | null;
  lastNameBangla?: string | null;
  dateOfBirth: string;
  gender: number;
  bloodGroup?: number | null;
  nidNumber?: string | null;
  birthCertificateNumber?: string | null;
  religion?: string | null;
  maritalStatus?: string | null;
  occupation?: string | null;
  phoneNumber: string;
  alternatePhoneNumber?: string | null;
  email?: string | null;
  presentDivision: number;
  presentDistrict: string;
  presentUpazila: string;
  presentAddressLine: string;
  permanentDivision?: number | null;
  permanentDistrict?: string | null;
  permanentUpazila?: string | null;
  permanentAddressLine?: string | null;
  guardianName?: string | null;
  guardianRelation?: string | null;
  guardianPhone?: string | null;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  allergies?: string | null;
  chronicConditions?: string | null;
}

export interface UpdatePatientDto {
  firstName: string;
  lastName: string;
  firstNameBangla?: string | null;
  lastNameBangla?: string | null;
  dateOfBirth: string;
  gender: number;
  bloodGroup?: number | null;
  religion?: string | null;
  maritalStatus?: string | null;
  occupation?: string | null;
  phoneNumber: string;
  alternatePhoneNumber?: string | null;
  email?: string | null;
  presentDivision: number;
  presentDistrict: string;
  presentUpazila: string;
  presentAddressLine: string;
  permanentDivision?: number | null;
  permanentDistrict?: string | null;
  permanentUpazila?: string | null;
  permanentAddressLine?: string | null;
  guardianName?: string | null;
  guardianRelation?: string | null;
  guardianPhone?: string | null;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  allergies?: string | null;
  chronicConditions?: string | null;
}

export interface PatientAppointment {
  appointmentId: number;
  appointmentCode: string;
  appointmentDate: string;
  appointmentTime: string;
  doctorName?: string;
  departmentName?: string;
  status: string | number;
  consultationFee?: number;
  isPaid?: boolean;
}

export interface PatientMedicalRecord {
  recordId: number;
  recordCode?: string;
  recordDate: string;
  doctorName?: string;
  chiefComplaint?: string;
  diagnosis?: string;
  treatmentPlan?: string;
}

export const GENDER_OPTIONS = [
  { value: 0, label: 'Male' },
  { value: 1, label: 'Female' },
  { value: 2, label: 'Other' },
];

export const BLOOD_GROUP_OPTIONS = [
  { value: 0, label: 'A+' },
  { value: 1, label: 'A-' },
  { value: 2, label: 'B+' },
  { value: 3, label: 'B-' },
  { value: 4, label: 'AB+' },
  { value: 5, label: 'AB-' },
  { value: 6, label: 'O+' },
  { value: 7, label: 'O-' },
];

export const DIVISION_OPTIONS = [
  { value: 0, label: 'Dhaka' },
  { value: 1, label: 'Chattogram' },
  { value: 2, label: 'Rajshahi' },
  { value: 3, label: 'Khulna' },
  { value: 4, label: 'Barishal' },
  { value: 5, label: 'Sylhet' },
  { value: 6, label: 'Rangpur' },
  { value: 7, label: 'Mymensingh' },
];

export function getGenderLabel(val: number | string | null | undefined): string {
  if (val === null || val === undefined || val === '') return '—';
  const num = Number(val);
  if (!isNaN(num)) {
    const found = GENDER_OPTIONS.find((g) => g.value === num);
    if (found) return found.label;
  }
  return String(val);
}

export function getBloodGroupLabel(val: number | string | null | undefined): string {
  if (val === null || val === undefined || val === '') return '—';
  const num = Number(val);
  if (!isNaN(num)) {
    const found = BLOOD_GROUP_OPTIONS.find((b) => b.value === num);
    if (found) return found.label;
  }
  const clean = String(val).toLowerCase();
  const foundByName = BLOOD_GROUP_OPTIONS.find((b) => b.label.toLowerCase() === clean);
  if (foundByName) return foundByName.label;
  return String(val);
}

export function getDivisionLabel(val: number | string | null | undefined): string {
  if (val === null || val === undefined || val === '') return '—';
  const num = Number(val);
  if (!isNaN(num)) {
    const found = DIVISION_OPTIONS.find((d) => d.value === num);
    if (found) return found.label;
  }
  return String(val);
}

@Injectable({ providedIn: 'root' })
export class PatientsService {
  private api = inject(ApiService);

  getAll(): Observable<Patient[]> {
    return this.api.get<Patient[]>('patient');
  }

  getById(id: number): Observable<Patient> {
    return this.api.get<Patient>(`patient/${id}`);
  }

  search(term: string): Observable<Patient[]> {
    return this.api.get<Patient[]>('patient/search', { term });
  }

  getRecent(count = 20): Observable<Patient[]> {
    return this.api.get<Patient[]>('patient/recent', { count });
  }

  create(dto: CreatePatientDto): Observable<{ patientId: number; patientCode: string; message: string }> {
    return this.api.post<{ patientId: number; patientCode: string; message: string }>('patient', dto);
  }

  update(id: number, dto: UpdatePatientDto): Observable<{ message: string }> {
    return this.api.put<{ message: string }>(`patient/${id}`, dto);
  }

  delete(id: number): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`patient/${id}`);
  }

  getAppointments(id: number): Observable<PatientAppointment[]> {
    return this.api.get<PatientAppointment[]>(`patient/${id}/appointments`);
  }

  getMedicalRecords(id: number): Observable<PatientMedicalRecord[]> {
    return this.api.get<PatientMedicalRecord[]>(`patient/${id}/medical-records`);
  }
}
