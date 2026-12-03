/** Mirrors HMS.Data.Entities.PreferredLanguage (serialized as number) */
export enum PreferredLanguage {
  Bangla = 0,
  English = 1,
}

/** All roles defined in the backend (see Role entity comment). */
export type AppRole =
  | 'Admin'
  | 'Doctor'
  | 'Patient'
  | 'Receptionist'
  | 'Pharmacist'
  | 'LabTechnician'
  | 'Nurse'
  | 'Accountant'
  | 'User';

export const ALL_ROLES: AppRole[] = [
  'Admin',
  'Doctor',
  'Nurse',
  'Receptionist',
  'Pharmacist',
  'LabTechnician',
  'Accountant',
  'Patient',
  'User',
];

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
  preferredLanguage: PreferredLanguage;
}

export interface UserDto {
  userId: number;
  username: string;
  email: string;
  phoneNumber: string;
  roles: string[];
  fullName?: string;
  isActive?: boolean;
  preferredLanguage?: PreferredLanguage;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: UserDto;
}

/** Generic `{ message }` style response used across the API. */
export interface ApiMessage {
  message?: string;
  errors?: string[] | Record<string, string[]>;
  [key: string]: unknown;
}
