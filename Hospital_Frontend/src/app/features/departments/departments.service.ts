import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/services/api.service';

export interface Department {
  departmentId: number;
  departmentName: string;
  name?: string;
  description?: string;
  floorNumber?: number | null;
  headDoctorId?: number | null;
  headDoctorName?: string;
  doctorCount?: number;
  isActive: boolean;
  createdAt?: string;
}

export interface CreateDepartmentDto {
  departmentName: string;
  description?: string | null;
  floorNumber?: number | null;
}

export interface UpdateDepartmentDto extends CreateDepartmentDto {
  headDoctorId?: number | null;
  isActive: boolean;
}

@Injectable({ providedIn: 'root' })
export class DepartmentsService {
  private api = inject(ApiService);

  getAll(): Observable<Department[]> {
    return this.api.get<Department[]>('department');
  }

  getById(id: number): Observable<Department> {
    return this.api.get<Department>(`department/${id}`);
  }

  getWithDoctors(id: number): Observable<any> {
    return this.api.get<any>(`department/${id}/doctors`);
  }

  create(dto: CreateDepartmentDto): Observable<unknown> {
    return this.api.post('department', dto);
  }

  update(id: number, dto: UpdateDepartmentDto): Observable<unknown> {
    return this.api.put(`department/${id}`, dto);
  }

  delete(id: number): Observable<unknown> {
    return this.api.delete(`department/${id}`);
  }
}
