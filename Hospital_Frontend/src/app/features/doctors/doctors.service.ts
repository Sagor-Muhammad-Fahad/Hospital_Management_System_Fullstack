import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiService } from '../../core/services/api.service';

export interface Doctor {
  doctorId: number;
  userId?: number | null;
  userName?: string;
  userEmail?: string;
  doctorCode: string;
  firstName: string;
  lastName: string;
  firstNameBangla?: string;
  lastNameBangla?: string;
  gender: string | number;
  bmdcRegistrationNumber: string;
  designation?: string;
  qualification?: string;
  departmentId?: number;
  departmentName?: string;
  specialization?: string;
  yearsOfExperience?: number;
  govtHospitalAffiliation?: string;
  consultationFee?: number;
  followUpFee?: number;
  phoneNumber?: string;
  email?: string;
  joiningDate?: string;
  bio?: string;
  profileImageUrl?: string;
  isAvailable: boolean;
  isActive: boolean;
}

export interface AvailableDoctorUser {
  userId: number;
  userName: string;
  email: string;
  phoneNumber?: string;
}

export interface DoctorSchedule {
  scheduleId: number;
  doctorId: number;
  dayOfWeek: number; // 0=Sunday...6=Saturday
  startTime: string;
  endTime: string;
  roomId?: number;
  roomNumber?: string;
  maxAppointments?: number;
  slotDurationMinutes?: number;
  effectiveFrom?: string;
  effectiveTo?: string;
  isActive: boolean;
}

export interface ProfileImageUploadResponse {
  fileId?: number;
  url?: string;
  fullUrl?: string;
  message?: string;
}

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const GENDER_LABELS: Record<number, string> = { 0: 'Male', 1: 'Female', 2: 'Other' };

export function isFemaleGender(gender?: string | number | null): boolean {
  if (gender === null || gender === undefined) return false;
  if (gender === 1 || gender === '1') return true;
  return String(gender).trim().toLowerCase() === 'female';
}

export function getDoctorFallbackAvatar(gender?: string | number | null): string {
  return isFemaleGender(gender) ? '/images/doctor-female-nolook.svg' : '/images/doctor-male-nolook.svg';
}

export function resolveDoctorImageUrl(
  url: string | null | undefined,
  gender?: string | number | null,
  version?: number,
): string {
  const fallback = getDoctorFallbackAvatar(gender);
  if (!url || typeof url !== 'string') {
    return fallback;
  }

  const trimmed = url.trim().replace(/\\/g, '/');
  if (
    !trimmed ||
    trimmed.includes('doctor-male-nolook.svg') ||
    trimmed.includes('doctor-female-nolook.svg')
  ) {
    return fallback;
  }

  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }

  const appendVersion = (targetUrl: string): string => {
    if (!version) return targetUrl;
    const base = targetUrl.split('?')[0];
    return `${base}?v=${version}`;
  };

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    if (trimmed.includes('/images/profiles/') || trimmed.includes('/uploads/')) {
      return appendVersion(trimmed);
    }
    return trimmed;
  }

  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;

  if (
    normalizedPath.startsWith('/images/profiles/') ||
    normalizedPath.startsWith('/uploads/')
  ) {
    const serverBase = environment.serverUrl.replace(/\/+$/, '');
    return appendVersion(`${serverBase}${normalizedPath}`);
  }

  return normalizedPath;
}

export function handleDoctorImageError(event: Event, gender?: string | number | null): void {
  const img = event?.target as HTMLImageElement | null;
  if (!img) return;
  const fallback = getDoctorFallbackAvatar(gender);
  if (img.dataset['fallbackApplied'] === '1' || img.src.endsWith(fallback)) {
    return;
  }
  img.dataset['fallbackApplied'] = '1';
  img.src = fallback;
}

@Injectable({ providedIn: 'root' })
export class DoctorsService {
  private api = inject(ApiService);

  /** Reactive cache-busting timestamp incremented whenever any doctor image or record is updated. */
  readonly imageVersion = signal<number>(Date.now());

  bumpImageVersion(): void {
    this.imageVersion.set(Date.now());
  }

  resolveImageUrl(url: string | null | undefined, gender?: string | number | null): string {
    return resolveDoctorImageUrl(url, gender, this.imageVersion());
  }

  avatarFor(doc: { profileImageUrl?: string | null; gender?: string | number | null } | null | undefined): string {
    if (!doc) return getDoctorFallbackAvatar(0);
    return this.resolveImageUrl(doc.profileImageUrl, doc.gender);
  }

  onImageError(event: Event, gender?: string | number | null): void {
    handleDoctorImageError(event, gender);
  }

  uploadProfileImage(file: File, doctorId = 0): Observable<ProfileImageUploadResponse> {
    const fd = new FormData();
    fd.append('File', file, file.name);
    fd.append('EntityType', 'Doctor');
    fd.append('EntityId', String(doctorId || 0));
    return this.api
      .upload<ProfileImageUploadResponse>('file/upload-profile-image', fd)
      .pipe(tap(() => this.bumpImageVersion()));
  }

  getAll(): Observable<Doctor[]> { return this.api.get<Doctor[]>('doctor'); }
  getAvailableUsers(currentDoctorId?: number): Observable<AvailableDoctorUser[]> {
    const params = currentDoctorId ? { currentDoctorId: String(currentDoctorId) } : undefined;
    return this.api.get<AvailableDoctorUser[]>('doctor/available-users', params);
  }
  getById(id: number): Observable<Doctor> { return this.api.get<Doctor>(`doctor/${id}`); }
  search(term: string): Observable<Doctor[]> { return this.api.get<Doctor[]>('doctor/search', { term }); }
  getAvailable(): Observable<Doctor[]> { return this.api.get<Doctor[]>('doctor/available'); }
  getByDepartment(deptId: number): Observable<Doctor[]> { return this.api.get<Doctor[]>(`doctor/department/${deptId}`); }
  getSchedules(id: number): Observable<DoctorSchedule[]> { return this.api.get<DoctorSchedule[]>(`doctor/${id}/schedules`); }
  create(dto: unknown): Observable<unknown> {
    return this.api.post('doctor', dto).pipe(tap(() => this.bumpImageVersion()));
  }
  update(id: number, dto: unknown): Observable<unknown> {
    return this.api.put(`doctor/${id}`, dto).pipe(tap(() => this.bumpImageVersion()));
  }
  delete(id: number): Observable<unknown> { return this.api.delete(`doctor/${id}`); }
  addSchedule(id: number, dto: unknown): Observable<unknown> { return this.api.post(`doctor/${id}/schedule`, dto); }
  updateSchedule(scheduleId: number, dto: unknown): Observable<unknown> { return this.api.put(`doctor/schedule/${scheduleId}`, dto); }
  deleteSchedule(scheduleId: number): Observable<unknown> { return this.api.delete(`doctor/schedule/${scheduleId}`); }
}
