import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { toEventRequest } from '../../core/api/mappers/event.mapper';
import { EventService } from '../event-service';
import { EventMock } from '../event-mock.model';
import { EventReport } from './event-report.model';

/**
 * Envía el formulario "Reportar" como un evento nuevo del backend.
 * La fuente y las notas se conservan dentro de `description` (ver `toEventRequest`).
 */
@Injectable({
  providedIn: 'root',
})
export class EventReportService {
  private readonly eventService = inject(EventService);

  submitReport(report: EventReport): Observable<EventMock> {
    return this.eventService.createEvent(toEventRequest(report));
  }
}
