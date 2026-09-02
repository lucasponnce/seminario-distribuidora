import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot } from '@angular/router';

import { AuthService } from './auth.service';
import { UserRole } from './auth.model';

export const roleGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const allowedRoles = route.data['roles'] as UserRole[] | undefined;
  const user = authService.getCurrentUser();

  if (user && allowedRoles && allowedRoles.includes(user.role)) {
    return true;
  }

  return router.createUrlTree(['/dashboard'], { queryParams: { denied: true } });
};