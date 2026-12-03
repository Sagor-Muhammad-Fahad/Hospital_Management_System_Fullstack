import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PaginatePipe, Pagination } from '../../../shared/components/pagination/pagination';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { AppUser, UsersService } from '../users.service';

const ALL_ROLES = ['Admin', 'Doctor', 'Nurse', 'Receptionist', 'Pharmacist', 'LabTechnician', 'Accountant', 'Patient', 'User'];

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, DatePipe, PageHeader, Pagination, PaginatePipe, Loader, EmptyState, StatusBadge],
  template: `
    <app-page-header title="User Management" subtitle="Manage system users and roles" icon="bi-people">
    </app-page-header>

    <!-- Filters -->
    <div class="hms-card mb-4 p-3">
      <div class="row g-3 align-items-center">
        <div class="col-md-5">
          <div class="input-group">
            <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-muted"></i></span>
            <input type="text" class="form-control border-start-0 ps-0" placeholder="Search users..."
              [value]="search()" (input)="search.set($any($event.target).value)">
          </div>
        </div>
        <div class="col-md-4">
          <select class="form-select hms-input" [value]="roleFilter()" (change)="roleFilter.set($any($event.target).value)">
            <option value="">All Roles</option>
            @for (r of roles; track r) { <option [value]="r">{{ r }}</option> }
          </select>
        </div>
        <div class="col-md-3 text-md-end"><small class="text-muted-2">{{ filtered().length }} user(s)</small></div>
      </div>
    </div>

    <div class="hms-card">
      @if (loading()) {
        <app-loader [rows]="6" />
      } @else if (!filtered().length) {
        <app-empty-state icon="bi-people" title="No users found" text="No users match your search." />
      } @else {
        <div class="table-responsive">
          <table class="table hms-table mb-0">
            <thead>
              <tr><th>User</th><th>Email</th><th>Roles</th><th>Status</th><th>Last Login</th><th class="text-end">Actions</th></tr>
            </thead>
            <tbody>
              @for (u of filtered() | paginate: page() : pageSize; track u.userId) {
                <tr>
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <div class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                           style="width:34px;height:34px;font-size:.75rem;background:var(--hms-gradient);">
                        {{ initials(u.fullName ?? u.userName) }}
                      </div>
                      <div>
                        <div class="fw-medium">{{ u.fullName ?? u.userName }}</div>
                        <div class="text-muted-2 small">{{ u.userName }}</div>
                      </div>
                    </div>
                  </td>
                  <td class="text-muted-2 small">{{ u.email }}</td>
                  <td>
                    <div class="d-flex flex-wrap gap-1">
                      @for (r of u.roles; track r) {
                        <span class="badge rounded-pill bg-primary-subtle text-primary">{{ r }}</span>
                      }
                    </div>
                  </td>
                  <td><app-status-badge [status]="u.isActive" /></td>
                  <td class="text-muted-2 small">
                    {{ u.lastLogin ? (u.lastLogin | date:'dd MMM yyyy, hh:mm a') : '—' }}
                  </td>
                  <td class="text-end">
                    <div class="d-inline-flex gap-1">
                      <button class="btn btn-icon btn-sm" [class.btn-soft-danger]="u.isActive"
                        [class.btn-soft-success]="!u.isActive" (click)="toggle(u)"
                        [title]="u.isActive ? 'Deactivate' : 'Activate'">
                        <i class="bi" [class.bi-person-x]="u.isActive" [class.bi-person-check]="!u.isActive"></i>
                      </button>
                      <button class="btn btn-icon btn-sm btn-soft-warning" (click)="openRoles(u)" title="Manage Roles">
                        <i class="bi bi-shield-lock"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [total]="filtered().length" [pageSize]="pageSize" [(page)]="page" />
      }
    </div>

    <!-- Roles modal overlay (simple) -->
    @if (roleUser()) {
      <div class="modal d-block" style="background:rgba(0,0,0,.5);">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content border-0 shadow-lg">
            <div class="modal-header">
              <h5 class="modal-title">Roles — {{ roleUser()!.userName }}</h5>
              <button class="btn-close" (click)="roleUser.set(null)"></button>
            </div>
            <div class="modal-body p-4">
              <p class="text-muted-2 small mb-3">Toggle roles for this user:</p>
              <div class="d-flex flex-wrap gap-2">
                @for (r of roles; track r) {
                  <button type="button" class="btn btn-sm rounded-pill"
                    [class.btn-primary]="hasRole(roleUser()!, r)"
                    [class.btn-outline-secondary]="!hasRole(roleUser()!, r)"
                    (click)="toggleRole(roleUser()!, r)">
                    {{ r }}
                  </button>
                }
              </div>
            </div>
            <div class="modal-footer"><button class="btn btn-light" (click)="roleUser.set(null)">Done</button></div>
          </div>
        </div>
      </div>
    }
  `,
})
export class UserList implements OnInit {
  private svc = inject(UsersService);
  private toast = inject(ToastService);

  users = signal<AppUser[]>([]);
  loading = signal(true);
  search = signal('');
  roleFilter = signal('');
  page = signal(1);
  pageSize = 10;
  roleUser = signal<AppUser | null>(null);
  readonly roles = ALL_ROLES;

  filtered = computed(() => {
    const t = this.search().toLowerCase();
    const r = this.roleFilter();
    return this.users().filter(u =>
      (!t || `${u.fullName ?? ''} ${u.userName} ${u.email}`.toLowerCase().includes(t)) &&
      (!r || u.roles.includes(r))
    );
  });

  initials(name: string) {
    return (name ?? '').split(' ').map(w => w[0] ?? '').slice(0, 2).join('').toUpperCase();
  }

  hasRole(u: AppUser, role: string) { return u.roles.includes(role); }

  ngOnInit() { this.load(); }
  load() {
    this.loading.set(true);
    this.svc.getAll().subscribe({
      next: (u) => { this.users.set(u ?? []); this.loading.set(false); },
      error: (e) => { this.toast.apiError(e); this.loading.set(false); },
    });
  }

  toggle(u: AppUser) {
    this.svc.toggleActive(u.userId, !u.isActive).subscribe({
      next: () => { u.isActive = !u.isActive; this.users.update(us => [...us]); this.toast.success('Status updated.'); },
      error: (e) => this.toast.apiError(e),
    });
  }

  openRoles(u: AppUser) { this.roleUser.set(Object.assign({}, u, { roles: [...u.roles] })); }

  toggleRole(u: AppUser, role: string) {
    const has = u.roles.includes(role);
    const op = has ? this.svc.removeRole(u.userId, role) : this.svc.assignRole(u.userId, { roleName: role });
    op.subscribe({
      next: () => {
        if (has) { u.roles = u.roles.filter(r => r !== role); } else { u.roles = [...u.roles, role]; }
        this.roleUser.set(Object.assign({}, u));
        this.users.update(us => us.map(x => x.userId === u.userId ? Object.assign({}, u) : x));
        this.toast.success(`Role ${has ? 'removed' : 'assigned'}.`);
      },
      error: (e) => this.toast.apiError(e),
    });
  }
}
