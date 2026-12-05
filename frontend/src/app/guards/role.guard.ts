
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route) => {

  const authService = inject(AuthService);
  const router = inject(Router);

  const requiredRoles: string[] = route.data['roles'] ?? [];

  const hasRequiredRole = requiredRoles.some(role =>
    authService.hasRole(role)
  );

  if (hasRequiredRole) {
    return true;
  }

  return router.createUrlTree(['/']);
};
