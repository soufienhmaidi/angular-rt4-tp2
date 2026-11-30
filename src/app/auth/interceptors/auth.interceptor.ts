import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { API_BASE_URL } from '../../core/api.config';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../../core/notification.service';
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const api = inject(API_BASE_URL).replace(/\/$/, '');
  const notifications = inject(NotificationService);
  const isApi = request.url === api || request.url.startsWith(`${api}/`);
  const isLogin = request.url.split('?')[0] === `${api}/Users/login`;
  if (isApi) auth.clearExpiredSession();
  const token = isApi && !isLogin ? auth.token() : null;
  // LoopBack accepte son jeton opaque dans Authorization, sans imposer un JWT.
  const outgoing = token
    ? request.clone({ headers: request.headers.set('Authorization', token) })
    : request;
  return next(outgoing).pipe(
    catchError((error: unknown) => {
      if (
        isApi &&
        !isLogin &&
        token &&
        error instanceof HttpErrorResponse &&
        error.status === 401
      ) {
        auth.logout();
        notifications.show('Votre session a expiré. Veuillez vous reconnecter.');
      }
      return throwError(() => error);
    }),
  );
};
