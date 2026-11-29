import { vi } from 'vitest';
import { Observable, of } from 'rxjs';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { EventChange } from '../event/event-history/event-change.model';
import { EventMock } from '../event/event-mock.model';
import { EventReport } from '../event/report-page/event-report.model';
import { Zone } from '../map/zones/zone.model';
import { AppNotification } from '../notifications/notification.model';
import { ForumConversation } from '../forum/forum-conversation-card/conversation-model';
import { ForumMessage } from '../forum/forum-message-card/message-model';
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

export class ZonesServiceStub {
  getZones = vi.fn((): Observable<Zone[]> => of([]));
  getZoneById = vi.fn((_id: number): Observable<Zone> => of());
  createZone = vi.fn((_request: unknown): Observable<Zone> => of());
  updateZone = vi.fn((_id: number, _request: unknown): Observable<Zone> => of());
  deleteZone = vi.fn((_id: number): Observable<{ deleted: boolean }> => of({ deleted: true }));
}

export class NotificationServiceStub {
  getByUserId = vi.fn((_userId: number): Observable<AppNotification[]> => of([]));
  markAllAsRead = vi.fn((_userId: number): Observable<void> => of(undefined));
  markAsRead = vi.fn((_userId: number, _notificationId: number): Observable<void> => of(undefined));
}

export class ConversationServiceStub {
  getAll = vi.fn((): Observable<ForumConversation[]> => of([]));
  create = vi.fn((_request: unknown): Observable<ForumConversation> => of());
  getByCreatorId = vi.fn((_id: number): Observable<ForumConversation[]> => of([]));
  getByTitle = vi.fn((_title: string): Observable<ForumConversation[]> => of([]));
  updateTitle = vi.fn((_id: number, _request: unknown): Observable<ForumConversation> => of());
  deleteById = vi.fn((_id: number): Observable<void> => of(undefined));
}

export class MessageServiceStub {
  getAll = vi.fn((): Observable<ForumMessage[]> => of([]));
  getByConversationId = vi.fn((_id: number): Observable<ForumMessage[]> => of([]));
  getByAuthorId = vi.fn((_id: number): Observable<ForumMessage[]> => of([]));
  create = vi.fn((_request: unknown): Observable<ForumMessage> => of());
  updateContent = vi.fn((_id: number, _request: unknown): Observable<ForumMessage> => of());
  deleteById = vi.fn((_id: number): Observable<void> => of(undefined));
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
