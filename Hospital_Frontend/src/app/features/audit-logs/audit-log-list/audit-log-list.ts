import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../../core/services/toast.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PaginatePipe, Pagination } from '../../../shared/components/pagination/pagination';
import { AuditLog, AuditLogsService } from '../audit-logs.service';

@Component({
  selector: 'app-audit-log-list',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, PageHeader, Pagination, PaginatePipe, Loader, EmptyState],
  template: `
    <app-page-header title="Audit Logs" subtitle="System activity and change history" icon="bi-journal-check">
      <button class="btn btn-outline-secondary d-flex align-items-center gap-2" (click)="load()">
        <i class="bi bi-arrow-clockwise"></i><span>Refresh</span>
      </button>
    </app-page-header>

    <!-- Filters -->
    <div class="hms-card mb-4 p-3">
      <div class="row g-3">
        <div class="col-md-3">
          <input type="text" class="form-control hms-input" placeholder="Filter by action..."
            [(ngModel)]="actionFilter" (ngModelChange)="page.set(1)">
        </div>
        <div class="col-md-3">
          <input type="text" class="form-control hms-input" placeholder="Filter by entity..."
            [(ngModel)]="entityFilter" (ngModelChange)="page.set(1)">
        </div>
        <div class="col-md-3">
          <input type="text" class="form-control hms-input" placeholder="Filter by user..."
            [(ngModel)]="userFilter" (ngModelChange)="page.set(1)">
        </div>
        <div class="col-md-3">
          <input type="date" class="form-control hms-input" [(ngModel)]="dateFilter" (ngModelChange)="page.set(1)">
        </div>
      </div>
    </div>

    <div class="hms-card">
      @if (loading()) {
        <app-loader [rows]="8" />
      } @else if (!filtered().length) {
        <app-empty-state icon="bi-journal-x" title="No logs found" text="No audit logs match your filters." />
      } @else {
        <div class="table-responsive">
          <table class="table hms-table mb-0">
            <thead>
              <tr><th>Time</th><th>User</th><th>Action</th><th>Entity</th><th>Entity ID</th><th>IP Address</th></tr>
            </thead>
            <tbody>
              @for (log of filtered() | paginate: page() : pageSize; track (log.auditLogId ?? log.logId ?? $index)) {
                <tr>
                  <td class="small text-muted-2 text-nowrap">{{ (log.timestamp ?? log.createdAt) | date:'short' }}</td>
                  <td class="fw-medium small">{{ log.userName ?? '—' }}</td>
                  <td>
                    <span class="badge rounded-pill"
                      [class.bg-danger-subtle]="isDelete(log.action)"
                      [class.text-danger]="isDelete(log.action)"
                      [class.bg-success-subtle]="isCreate(log.action)"
                      [class.text-success]="isCreate(log.action)"
                      [class.bg-warning-subtle]="isUpdate(log.action)"
                      [class.text-warning]="isUpdate(log.action)"
                      [class.bg-secondary-subtle]="!isDelete(log.action) && !isCreate(log.action) && !isUpdate(log.action)"
                      [class.text-secondary]="!isDelete(log.action) && !isCreate(log.action) && !isUpdate(log.action)">
                      {{ log.action }}
                    </span>
                  </td>
                  <td class="small">{{ log.entityName }}</td>
                  <td class="small font-monospace text-muted-2">{{ log.entityId ?? '—' }}</td>
                  <td class="small text-muted-2">{{ log.ipAddress ?? '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [total]="filtered().length" [pageSize]="pageSize" [(page)]="page" />
      }
    </div>
  `,
})
export class AuditLogList implements OnInit {
  private svc = inject(AuditLogsService);
  private toast = inject(ToastService);

  logs = signal<AuditLog[]>([]);
  loading = signal(true);
  page = signal(1);
  pageSize = 15;
  actionFilter = '';
  entityFilter = '';
  userFilter = '';
  dateFilter = '';

  filtered = computed(() => {
    const a = this.actionFilter.toLowerCase();
    const e = this.entityFilter.toLowerCase();
    const u = this.userFilter.toLowerCase();
    const d = this.dateFilter;
    return this.logs().filter(l =>
      (!a || l.action.toLowerCase().includes(a)) &&
      (!e || l.entityName.toLowerCase().includes(e)) &&
      (!u || (l.userName ?? '').toLowerCase().includes(u)) &&
      (!d || (l.timestamp ?? l.createdAt ?? '').startsWith(d))
    );
  });

  isCreate(action: string) { return /create|insert|add|register/i.test(action); }
  isUpdate(action: string) { return /update|edit|modify|patch/i.test(action); }
  isDelete(action: string) { return /delete|remove|cancel|deactivate/i.test(action); }

  ngOnInit() { this.load(); }
  load() {
    this.loading.set(true);
    this.svc.getAll().subscribe({
      next: (l) => { this.logs.set(l ?? []); this.loading.set(false); },
      error: (e) => { this.toast.apiError(e); this.loading.set(false); },
    });
  }
}
