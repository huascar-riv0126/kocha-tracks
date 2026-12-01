import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, tap, timeout } from 'rxjs';
import { LoadingSkeleton } from '../../shared/loading-skeleton/loading-skeleton';
import { ApiError, apiErrorKey, asApiError } from '../../core/api/api-error.model';
import { GetStringsPipe } from '../../core/strings/get-strings-pipe';
import { Source } from '../source-model';
import { SourceCard } from './source-card/source-card';
import { SourcesService } from '../sources-service';

const SOURCES_TIMEOUT_MS = 15_000;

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
    const error = this.error();
    return error ? apiErrorKey(error) : null;
  });

  readonly sources = toSignal<Source[] | undefined>(
    this.sourcesService.getSources().pipe(
      timeout(SOURCES_TIMEOUT_MS),
      catchError((error: unknown) => {
        this.error.set(asApiError(error));
        this.loading.set(false);
        // Un valor evita que `toSignal` vuelva a lanzar el error al leer la señal.
        return of(undefined as Source[] | undefined);
      }),
      tap(() => this.loading.set(false)),
    ),
    { initialValue: undefined },
  );
}
