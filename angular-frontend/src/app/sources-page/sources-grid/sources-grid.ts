import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, tap, timeout } from 'rxjs';
import { LoadingSkeleton } from '../../shared/loading-skeleton/loading-skeleton';
import { ApiError, NETWORK_ERROR_MESSAGE } from '../../core/api/api-error.model';
import { GetStringsPipe } from '../../core/strings/get-strings-pipe';
import { Source } from '../source-model';
import { SourceCard } from './source-card/source-card';
import { SourcesService } from '../sources-service';

const SOURCES_TIMEOUT_MS = 15_000;

function isApiError(error: unknown): error is ApiError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    'message' in error
  );
}

/** `timeout()` emite un `TimeoutError`, que también se trata como error de red. */
function toApiError(error: unknown): ApiError {
  return isApiError(error) ? error : { status: 0, message: NETWORK_ERROR_MESSAGE };
}

@Component({
  selector: 'app-sources-grid',
  standalone: true,
  imports: [LoadingSkeleton, SourceCard, GetStringsPipe],
  templateUrl: './sources-grid.html',
})
export class SourcesGrid {
  private readonly sourcesService = inject(SourcesService);

  readonly loading = signal(true);
  readonly error = signal<ApiError | null>(null);

  readonly errorKey = computed(() => {
    switch (this.error()?.status) {
      case 0:
        return 'common.error.network';
      case 429:
        return 'common.error.429';
      case 500:
        return 'common.error.500';
      default:
        return 'common.error.unknown';
    }
  });

  readonly sources = toSignal<Source[] | undefined>(
    this.sourcesService.getSources().pipe(
      timeout(SOURCES_TIMEOUT_MS),
      catchError((error: unknown) => {
        this.error.set(toApiError(error));
        this.loading.set(false);
        // Un valor evita que `toSignal` vuelva a lanzar el error al leer la señal.
        return of(undefined as Source[] | undefined);
      }),
      tap(() => this.loading.set(false)),
    ),
    { initialValue: undefined },
  );
}
