import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/services/api.service';

export interface AuditLog {
  auditLogId?: number;
  logId?: number;
  userId?: number;
  userName?: string;
  action: string;
  entityName: string;
  entityId?: string;
  oldValues?: string;
  newValues?: string;
  ipAddress?: string;
  userAgent?: string;
  timestamp?: string;
  createdAt?: string;
}

@Injectable({ providedIn: 'root' })
export class AuditLogsService {
  private api = inject(ApiService);

  getAll(params?: { userId?: number; action?: string; entityName?: string; from?: string; to?: string }): Observable<AuditLog[]> {
    return this.api.get<AuditLog[]>('auditlog', params);
  }

  getByEntity(entityName: string, entityId?: string): Observable<AuditLog[]> {
    return this.api.get<AuditLog[]>(`auditlog/entity/${encodeURIComponent(entityName)}`, { entityId });
  }
}
