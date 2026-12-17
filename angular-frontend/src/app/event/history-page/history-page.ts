
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';

import { DOCUMENT } from '@angular/common';

import {
  pendingUntilEvent,
  toObservable,
  toSignal,
} from '@angular/core/rxjs-interop';

import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { catchError, of, switchMap } from 'rxjs';

import {
  apiErrorKey,
  ApiError,
  asApiError,
} from '../../core/api/api-error.model';

import { SourcesService } from '../../sources-page/sources-service';
import { EventMock } from '../event-mock.model';
import { EventHistory } from '../event-history/event-history';
import { EventChange } from '../event-history/event-change.model';
import { EventHistoryService } from '../event-history-service';

import { HistoryEventCard } from './history-event-card/history-event-card';

import {
  HistorySourcesCard,
  HistorySource,
} from './history-sources-card/history-sources-card';

import { HistoryHelpCard } from './history-help-card/history-help-card';

@Component({
  selector: 'app-event-history-page',
  imports: [
    EventHistory,
    HistoryEventCard,
    HistorySourcesCard,
    HistoryHelpCard,
    RouterLink,
    TranslocoPipe,
  ],
  templateUrl: './history-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventHistoryPage {
  readonly event = input.required<EventMock>();

  private readonly historyService = inject(EventHistoryService);
  private readonly sourcesService = inject(SourcesService);
  private readonly document = inject(DOCUMENT);

  private readonly historyError = signal<ApiError | null>(null);
  private readonly sourcesError = signal<ApiError | null>(null);

  private readonly historyRequest = toSignal<
    readonly EventChange[] | null
  >(
    toObservable(this.event).pipe(
      switchMap((event) =>
        this.historyService.getHistoryByEventId(event.id).pipe(
          catchError((error: unknown) => {
            this.historyError.set(asApiError(error));
            return of<readonly EventChange[]>([]);
          }),
        ),
      ),
      pendingUntilEvent(),
    ),
    { initialValue: null },
  );

  private readonly sourcesRequest = toSignal<
    readonly HistorySource[] | null
  >(
    this.sourcesService.getSources().pipe(
      catchError((error: unknown) => {
        this.sourcesError.set(asApiError(error));
        return of<readonly HistorySource[]>([]);
      }),
      pendingUntilEvent(),
    ),
    { initialValue: null },
  );

  readonly loading = computed(
    () =>
      this.historyRequest() === null ||
      this.sourcesRequest() === null,
  );

  readonly errorKey = computed(() => {
    const error = this.historyError() ?? this.sourcesError();

    return error ? apiErrorKey(error) : null;
  });

  readonly changes = computed<readonly EventChange[]>(
    () => this.historyRequest() ?? [],
  );

  readonly sources = computed<readonly HistorySource[]>(
    () => this.sourcesRequest() ?? [],
  );

  async shareHistory(): Promise<void> {
    const browserWindow = this.document.defaultView;
    const clipboard = browserWindow?.navigator.clipboard;

    if (!browserWindow || !clipboard?.writeText) {
      return;
    }

    try {
      await clipboard.writeText(browserWindow.location.href);
    } catch {
      // El navegador puede bloquear el portapapeles
      // cuando no hay permisos disponibles.
    }
  }
}
