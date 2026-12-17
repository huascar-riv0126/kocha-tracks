import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { currentUser } from '../../user/user-service';
import { AuthTokenService } from './auth-token.service';
import { isJwtExpired } from './jwt.util';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const tokenService = inject(AuthTokenService);
  const token = tokenService.token();

  if (token !== null && isJwtExpired(token)) {
    tokenService.clear();
    currentUser.set(null);
  }

  const activeToken = tokenService.token();
  const authenticatedRequest = activeToken
    ? request.clone({
        setHeaders: { Authorization: `Bearer ${activeToken}` },
      })
    : request;

  return next(authenticatedRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        tokenService.clear();
        currentUser.set(null);
      }

      return throwError(() => error);
    })
  );
};
