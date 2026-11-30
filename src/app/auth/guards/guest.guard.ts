import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  auth.clearExpiredSession();
  return !auth.isAuthenticated() || inject(Router).createUrlTree(['/cvs']);
};
