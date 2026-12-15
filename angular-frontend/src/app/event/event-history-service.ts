import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { catchApiError } from '../core/api/api-error.model';
import type { EventHistoryResponseDto } from '../core/api/dtos/event.dto';
import { toEventChanges } from '../core/api/mappers/event.mapper';
import type { EventChange } from './event-history/event-change.model';

@Injectable({
  providedIn: 'root',
})
export class EventHistoryService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  getAllHistory(): Observable<EventChange[]> {
    return this.http
      .get<EventHistoryResponseDto[]>(`${this.baseUrl}${API_ENDPOINTS.eventHistory.root}`)
      .pipe(map((dtos) => toEventChanges(dtos)), catchApiError());
  }

  getHistoryByEventId(eventId: number): Observable<EventChange[]> {
    return this.http
      .get<EventHistoryResponseDto[]>(
        `${this.baseUrl}${API_ENDPOINTS.eventHistory.byEventId(eventId)}`,
      )
      .pipe(map((dtos) => toEventChanges(dtos, eventId)), catchApiError());
  }
}
