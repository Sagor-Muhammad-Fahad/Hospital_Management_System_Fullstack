import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/services/api.service';

export interface AppUser {
  userId: number;
  userName: string;
  email: string;
  phoneNumber?: string;
  fullName?: string;
  roles: string[];
  isActive: boolean;
  createdAt?: string;
  lastLogin?: string;
}

export interface UpdateUserRoleDto {
  roleName: string;
}

@Injectable({ providedIn: 'root' })
export class UsersService {
  private api = inject(ApiService);

  getAll(): Observable<AppUser[]>             { return this.api.get<AppUser[]>('user'); }
  getById(id: number): Observable<AppUser>    { return this.api.get<AppUser>(`user/${id}`); }
  getRoles(): Observable<string[]>            { return this.api.get<string[]>('user/roles'); }

  /** Assign role by name — POST /user/{userId}/roles  { roleName } */
  assignRole(userId: number, dto: UpdateUserRoleDto): Observable<unknown> {
    return this.api.post(`user/${userId}/roles`, dto);
  }

  /** Remove role by name — DELETE /user/{userId}/roles/{roleName} */
  removeRole(userId: number, roleName: string): Observable<unknown> {
    return this.api.delete(`user/${userId}/roles/${roleName}`);
  }

  /** Set active/inactive — PUT /user/{id}/status  { isActive } */
  toggleActive(userId: number, isActive: boolean): Observable<unknown> {
    return this.api.put(`user/${userId}/status`, { isActive });
  }
}
