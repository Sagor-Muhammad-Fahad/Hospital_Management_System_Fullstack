import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/services/api.service';

export type DiagnosisType = 'Primary' | 'Secondary' | 'Provisional' | 'Confirmed' | number;

export interface Diagnosis {
  diagnosisId?: number;
  medicalRecordId?: number;
  diagnosisName: string;
  icd10Code?: string;
  diagnosisType: DiagnosisType;
  notes?: string;
  diagnosedAt?: string;
}

export interface PrescriptionItem {
  prescriptionItemId?: number;
  prescriptionId?: number;
  medicineId: number;
  medicineName?: string;
  genericName?: string;
  strength?: string;
  form?: string | number;
  dosageInstruction?: string;
  frequency?: string;
  duration?: string;
  quantity?: number;
  instructions?: string;
  route?: string;
}

export interface Prescription {
  prescriptionId: number;
  prescriptionCode: string;
  medicalRecordId: number;
  patientId: number;
  doctorId: number;
  patientName?: string;
  doctorName?: string;
  prescriptionDate: string;
  adviceNotes?: string;
  followUpDate?: string;
  isDispensed: boolean;
  createdAt?: string;
  items?: PrescriptionItem[];
}

export interface MedicalRecord {
  recordId: number;
  patientId: number;
  doctorId: number;
  appointmentId?: number;
  patientName?: string;
  patientCode?: string;
  doctorName?: string;
  doctorCode?: string;
  specialization?: string;
  patient?: {
    patientId: number;
    patientCode?: string;
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    gender?: string | number;
    dateOfBirth?: string;
    bloodGroup?: string;
  };
  doctor?: {
    doctorId: number;
    doctorCode?: string;
    firstName?: string;
    lastName?: string;
    specialization?: string;
    departmentName?: string;
    phoneNumber?: string;
  };
  visitDate: string;
  chiefComplaint: string;
  historyOfPresentIllness?: string;
  heightCm?: number;
  weightKg?: number;
  bloodPressure?: string;
  temperatureCelsius?: number;
  pulseRate?: number;
  respiratoryRate?: number;
  spO2?: number;
  bmi?: number;
  clinicalNotes?: string;
  followUpDate?: string;
  createdAt?: string;
  diagnoses?: Diagnosis[];
  prescriptions?: Prescription[];
}

export interface MedicalRecordDetailResponse {
  record: MedicalRecord;
  diagnoses: Diagnosis[];
  prescriptions: Prescription[];
}

export interface PrescriptionDetailResponse {
  prescription: Prescription;
  items: PrescriptionItem[];
}

export interface CreateMedicalRecordDto {
  patientId: number;
  doctorId: number;
  appointmentId?: number | null;
  visitDate?: string | null;
  chiefComplaint: string;
  historyOfPresentIllness?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  bloodPressure?: string | null;
  temperatureCelsius?: number | null;
  pulseRate?: number | null;
  respiratoryRate?: number | null;
  spO2?: number | null;
  clinicalNotes?: string | null;
  followUpDate?: string | null;
  diagnoses?: CreateDiagnosisDto[];
}

export interface UpdateMedicalRecordDto {
  chiefComplaint: string;
  historyOfPresentIllness?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  bloodPressure?: string | null;
  temperatureCelsius?: number | null;
  pulseRate?: number | null;
  respiratoryRate?: number | null;
  spO2?: number | null;
  clinicalNotes?: string | null;
  followUpDate?: string | null;
}

export interface CreateDiagnosisDto {
  diagnosisName: string;
  icd10Code?: string | null;
  diagnosisType?: DiagnosisType;
  notes?: string | null;
}

export interface CreatePrescriptionItemDto {
  medicineId: number;
  dosageInstruction?: string | null;
  frequency?: string | null;
  duration?: string | null;
  quantity?: number | null;
  instructions?: string | null;
  route?: string | null;
}

export interface CreatePrescriptionDto {
  prescriptionCode: string;
  patientId: number;
  doctorId: number;
  adviceNotes?: string | null;
  followUpDate?: string | null;
  items?: CreatePrescriptionItemDto[];
}

export interface PatientLookup {
  patientId: number;
  patientCode: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  gender?: string | number;
  dateOfBirth?: string;
}

export interface DoctorLookup {
  doctorId: number;
  doctorCode: string;
  firstName: string;
  lastName: string;
  specialization?: string;
  departmentName?: string;
}

@Injectable({ providedIn: 'root' })
export class MedicalRecordsService {
  private api = inject(ApiService);

  getAll(): Observable<MedicalRecord[]> {
    return this.api.get<MedicalRecord[]>('medicalrecord');
  }

  getById(id: number): Observable<MedicalRecordDetailResponse> {
    return this.api.get<MedicalRecordDetailResponse>(`medicalrecord/${id}`);
  }

  getByPatient(patientId: number): Observable<MedicalRecord[]> {
    return this.api.get<MedicalRecord[]>(`medicalrecord/patient/${patientId}`);
  }

  getByDoctor(doctorId: number): Observable<MedicalRecord[]> {
    return this.api.get<MedicalRecord[]>(`medicalrecord/doctor/${doctorId}`);
  }

  getByDateRange(from: string, to: string): Observable<MedicalRecord[]> {
    return this.api.get<MedicalRecord[]>('medicalrecord/daterange', { from, to });
  }

  create(dto: CreateMedicalRecordDto): Observable<{ recordId: number; message: string }> {
    return this.api.post<{ recordId: number; message: string }>('medicalrecord', dto);
  }

  update(id: number, dto: UpdateMedicalRecordDto): Observable<{ message: string }> {
    return this.api.put<{ message: string }>(`medicalrecord/${id}`, dto);
  }

  addDiagnosis(recordId: number, dto: CreateDiagnosisDto): Observable<{ diagnosisId: number; message: string }> {
    return this.api.post<{ diagnosisId: number; message: string }>(`medicalrecord/${recordId}/diagnosis`, dto);
  }

  getDiagnoses(recordId: number): Observable<Diagnosis[]> {
    return this.api.get<Diagnosis[]>(`medicalrecord/${recordId}/diagnoses`);
  }

  getPrescription(id: number): Observable<PrescriptionDetailResponse> {
    return this.api.get<PrescriptionDetailResponse>(`medicalrecord/prescription/${id}`);
  }

  getPrescriptionsByPatient(patientId: number): Observable<Prescription[]> {
    return this.api.get<Prescription[]>(`medicalrecord/prescription/patient/${patientId}`);
  }

  getUndispensedPrescriptions(): Observable<Prescription[]> {
    return this.api.get<Prescription[]>('medicalrecord/prescription/undispensed');
  }

  createPrescription(recordId: number, dto: CreatePrescriptionDto): Observable<{ prescriptionId: number; prescriptionCode: string; message: string }> {
    return this.api.post<{ prescriptionId: number; prescriptionCode: string; message: string }>(`medicalrecord/${recordId}/prescription`, dto);
  }

  markPrescriptionDispensed(id: number): Observable<{ message: string }> {
    return this.api.put<{ message: string }>(`medicalrecord/prescription/${id}/dispense`);
  }

  getPatients(): Observable<PatientLookup[]> {
    return this.api.get<PatientLookup[]>('patient');
  }

  getDoctors(): Observable<DoctorLookup[]> {
    return this.api.get<DoctorLookup[]>('doctor');
  }

  getMedicines(): Observable<any[]> {
    return this.api.get<any[]>('pharmacy/medicines');
  }
}
