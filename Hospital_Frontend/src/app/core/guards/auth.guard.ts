import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Requires a logged-in user. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isLoggedIn()) return true;
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Only for guests (login/register). */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isLoggedIn() ? router.createUrlTree(['/dashboard']) : true;
};

/**
 * Role-based guard. Put allowed roles in route data:
 *   { path: 'x', canActivate: [roleGuard], data: { roles: ['Admin', 'Doctor'] } }
 * Missing/empty `roles` = any authenticated user.
 */
export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const roles = (route.data?.['roles'] as string[] | undefined) ?? [];
  if (!auth.isLoggedIn()) return router.createUrlTree(['/login']);
  return auth.hasRole(...roles) ? true : router.createUrlTree(['/forbidden']);
};
