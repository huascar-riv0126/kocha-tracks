import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { catchError, of, throwError, type Observable } from 'rxjs';
import { asApiError } from '../core/api/api-error.model';
import { EventService } from './event-service';
import { EventMock } from './event-mock.model';

/** Redirección interna sin cambiar la URL visible, igual que el resolver anterior. */
function notFound(router: Router): RedirectCommand {
  return new RedirectCommand(router.parseUrl('/404'), { skipLocationChange: true });
}

/**
 * Resuelve el evento antes de activar la ruta. Solo el 404 se considera una
 * ausencia legítima; otros fallos (429, red, 500) se propagan al router.
 */
export const eventResolver: ResolveFn<Observable<EventMock | RedirectCommand>> = (route) => {
  const router = inject(Router);
  const eventService = inject(EventService);
  const rawId = route.paramMap.get('eventId') ?? '';

  if (!/^[1-9]\d{0,9}$/.test(rawId)) {
    return of(notFound(router));
  }

  return eventService.getEventById(Number(rawId)).pipe(
    catchError((error: unknown) => {
      const apiError = asApiError(error);
      if (apiError.status === 404) {
        return of(notFound(router));
      }
      return throwError(() => apiError);
    }),
  );
};
