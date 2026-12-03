import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, map, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { I18nService } from '../services/i18n.service';
import { ToastService } from '../services/toast.service';
import { camelizeKeys } from '../utils/case.util';

const PUBLIC_AUTH = ['auth/login', 'auth/register', 'auth/refresh-token'];

/**
 * 1. Adds `Authorization: Bearer <token>` to API calls.
 * 2. Normalizes every JSON response (and error body) to camelCase.
 * 3. On 401, rotates the refresh token once and retries; otherwise logs out.
 */
export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);
  const i18n = inject(I18nService);

  const isApi = req.url.startsWith(environment.apiUrl);
  const isPublicAuth = PUBLIC_AUTH.some((p) => req.url.includes(p));

  const send = (token: string | null): Observable<HttpEvent<unknown>> =>
    handle(isApi && token && !isPublicAuth ? withToken(req, token) : req, next);

  return send(auth.accessToken).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && isApi && !isPublicAuth && auth.refreshToken) {
        return auth.refresh().pipe(
          switchMap((newToken) => {
            if (!newToken) {
              expire(auth, toast, i18n);
              return throwError(() => err);
            }
            return send(newToken);
          }),
        );
      }
      if (err instanceof HttpErrorResponse && err.status === 401 && isApi && !isPublicAuth) {
        expire(auth, toast, i18n);
      }
      return throwError(() => err);
    }),
  );
};

function withToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

function handle(req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
  return next(req).pipe(
    map((event) => {
      if (event instanceof HttpResponse && event.body && typeof event.body === 'object' && !(event.body instanceof Blob)) {
        return event.clone({ body: camelizeKeys(event.body) });
      }
      return event;
    }),
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.error && typeof err.error === 'object' && !(err.error instanceof Blob)) {
        return throwError(
          () =>
            new HttpErrorResponse({
              error: camelizeKeys(err.error),
              headers: err.headers,
              status: err.status,
              statusText: err.statusText,
              url: err.url ?? undefined,
            }),
        );
      }
      return throwError(() => err);
    }),
  );
}

let expiredShown = false;
function expire(auth: AuthService, toast: ToastService, i18n: I18nService): void {
  if (!auth.user()) return;
  auth.logout();
  if (!expiredShown) {
    expiredShown = true;
    toast.warning(i18n.t('auth.sessionExpired'));
    setTimeout(() => (expiredShown = false), 3000);
  }
}
