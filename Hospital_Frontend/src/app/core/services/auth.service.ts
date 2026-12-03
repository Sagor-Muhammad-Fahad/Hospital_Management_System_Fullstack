import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, map, of, shareReplay, tap, catchError } from 'rxjs';
import {
  ApiMessage,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  UserDto,
} from '../models/auth.models';
import { ApiService } from './api.service';

const ACCESS_KEY = 'hms_access_token';
const REFRESH_KEY = 'hms_refresh_token';
const USER_KEY = 'hms_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);
  private router = inject(Router);

  private readonly _user = signal<UserDto | null>(this.readUser());
  readonly user = this._user.asReadonly();
  readonly currentUser = this.user;
  readonly isLoggedIn = computed(() => !!this._user() && !!this.accessToken);
  readonly roles = computed(() => this._user()?.roles ?? []);
  readonly primaryRole = computed(() => this.roles()[0] ?? '');

  private refreshInFlight$: Observable<string | null> | null = null;

  get accessToken(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  }

  get refreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  }

  login(body: LoginRequest): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('auth/login', body).pipe(tap((res) => this.storeSession(res)));
  }

  register(body: RegisterRequest): Observable<ApiMessage> {
    return this.api.post<ApiMessage>('auth/register', body);
  }

  me(): Observable<UserDto> {
    return this.api.get<UserDto>('auth/me').pipe(
      tap((u) => {
        this._user.set(u);
        localStorage.setItem(USER_KEY, JSON.stringify(u));
      }),
    );
  }

  updateUserSession(partial: Partial<UserDto>): void {
    const current = this._user();
    if (!current) return;
    const updated: UserDto = { ...current, ...partial };
    this._user.set(updated);
    localStorage.setItem(USER_KEY, JSON.stringify(updated));
  }

  /**
   * Rotates the refresh token. Concurrent callers share the same request.
   * Emits the new access token, or null if refresh failed.
   */
  refresh(): Observable<string | null> {
    const token = this.refreshToken;
    if (!token) return of(null);
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = this.api.post<AuthResponse>('auth/refresh-token', { refreshToken: token }).pipe(
        tap((res) => this.storeSession(res)),
        map((res) => res.accessToken),
        catchError(() => of(null)),
        finalize(() => (this.refreshInFlight$ = null)),
        shareReplay(1),
      );
    }
    return this.refreshInFlight$;
  }

  logout(redirect = true): void {
    const token = this.refreshToken;
    if (token && this.accessToken) {
      // fire-and-forget revoke
      this.api.post('auth/revoke-token', { refreshToken: token }).subscribe({ error: () => {} });
    }
    this.clearSession();
    if (redirect) this.router.navigate(['/login']);
  }

  clearSession(): void {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    this._user.set(null);
  }

  hasRole(...roles: string[]): boolean {
    if (!roles.length) return true;
    const mine = this.roles();
    return roles.some((r) => mine.includes(r));
  }

  private storeSession(res: AuthResponse): void {
    localStorage.setItem(ACCESS_KEY, res.accessToken);
    localStorage.setItem(REFRESH_KEY, res.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    this._user.set(res.user);
  }

  private readUser(): UserDto | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as UserDto) : null;
    } catch {
      return null;
    }
  }
}
