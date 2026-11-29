import { vi } from 'vitest';
import { Observable, of } from 'rxjs';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { EventChange } from '../event/event-history/event-change.model';
import { EventMock } from '../event/event-mock.model';
import { EventReport } from '../event/report-page/event-report.model';
import { Source } from '../sources-page/source-model';

export class SourcesServiceStub {
  getSources = vi.fn(() => of<Source[]>([]));
}

export class StringsServiceStub {
  get = vi.fn((key: string) => key);
}

export class EventServiceStub {
  getEventById = vi.fn((_id: number): Observable<EventMock> => of());
  getAllEvents = vi.fn((): Observable<EventMock[]> => of([]));
  createEvent = vi.fn((_event: unknown): Observable<EventMock> => of());
}

export class EventHistoryServiceStub {
  getHistoryByEventId = vi.fn((_eventId: number): Observable<EventChange[]> => of([]));
  getAllHistory = vi.fn((): Observable<EventChange[]> => of([]));
}

export class EventReportServiceStub {
  submitReport = vi.fn((report: EventReport): Observable<EventReport> => of(report));
}

export function getTranslocoTestingModule(langs: Record<string, any> = {}) {
  return TranslocoTestingModule.forRoot({
    langs: {
      es: {},
      en: {},
      ...langs,
    },
    translocoConfig: {
      availableLangs: ['es', 'en'],
      defaultLang: 'es',
    },
    preloadLangs: true,
  });
}
