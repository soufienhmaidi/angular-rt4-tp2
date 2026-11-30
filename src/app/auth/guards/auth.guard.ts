import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  auth.clearExpiredSession();
  return (
    auth.isAuthenticated() ||
    inject(Router).createUrlTree(['/connexion'], { queryParams: { returnUrl: state.url } })
  );
};
