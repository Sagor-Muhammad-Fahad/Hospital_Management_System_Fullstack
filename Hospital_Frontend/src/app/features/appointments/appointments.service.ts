import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/services/api.service';

export type AppointmentStatus = 'Pending' | 'Confirmed' | 'CheckedIn' | 'InProgress' | 'Completed' | 'Cancelled' | 'NoShow';
export type AppointmentType = 'New' | 'FollowUp';

export interface Appointment {
  appointmentId: number;
  appointmentCode: string;
  patientId: number;
  patientName?: string;
  patientCode?: string;
  patientPhone?: string;
  doctorId: number;
  doctorName?: string;
  doctorCode?: string;
  departmentId?: number;
  departmentName?: string;
  scheduleId?: number | null;
  appointmentDate: string;
  appointmentTime: string;
  appointmentType: string | number;
  status: string | number;
  tokenNumber?: number;
  tokenStatus?: string;
  reasonForVisit?: string;
  chiefComplaint?: string;
  consultationFee?: number;
  isPaid?: boolean;
  notes?: string;
  bookedAt?: string;
  createdAt?: string;
}

export interface CreateAppointmentDto {
  appointmentCode: string;
  patientId: number;
  doctorId: number;
  departmentId: number;
  scheduleId?: number | null;
  appointmentDate: string;
  appointmentTime: string;
  appointmentType: number;
  reasonForVisit?: string | null;
  consultationFee: number;
  notes?: string | null;
  generateToken: boolean;
}

export interface UpdateAppointmentDto {
  appointmentDate: string;
  appointmentTime: string;
  appointmentType: number;
  reasonForVisit?: string | null;
  consultationFee: number;
  notes?: string | null;
  isPaid: boolean;
}

@Injectable({ providedIn: 'root' })
export class AppointmentsService {
  private api = inject(ApiService);

  getAll(): Observable<Appointment[]> {
    return this.api.get<Appointment[]>('appointment');
  }

  getById(id: number): Observable<Appointment> {
    return this.api.get<Appointment>(`appointment/${id}`);
  }

  getToday(): Observable<Appointment[]> {
    return this.api.get<Appointment[]>('appointment/today');
  }

  getByPatient(patientId: number): Observable<Appointment[]> {
    return this.api.get<Appointment[]>(`appointment/patient/${patientId}`);
  }

  getByDoctor(doctorId: number): Observable<Appointment[]> {
    return this.api.get<Appointment[]>(`appointment/doctor/${doctorId}`);
  }

  create(dto: CreateAppointmentDto): Observable<unknown> {
    return this.api.post('appointment', dto);
  }

  update(id: number, dto: UpdateAppointmentDto): Observable<unknown> {
    return this.api.put(`appointment/${id}`, dto);
  }

  updateStatus(id: number, status: number, cancelledReason?: string): Observable<unknown> {
    return this.api.put(`appointment/${id}/status`, { status, cancelledReason });
  }

  generateToken(id: number): Observable<unknown> {
    return this.api.post(`appointment/${id}/token`, {});
  }

  delete(id: number): Observable<unknown> {
    return this.api.delete(`appointment/${id}`);
  }
}

export const APPOINTMENT_STATUS_LABELS: Record<number, string> = {
  0: 'Pending',
  1: 'Confirmed',
  2: 'CheckedIn',
  3: 'InProgress',
  4: 'Completed',
  5: 'Cancelled',
  6: 'NoShow',
};

export const APPOINTMENT_TYPE_LABELS: Record<number, string> = {
  0: 'New',
  1: 'Follow-Up',
};
