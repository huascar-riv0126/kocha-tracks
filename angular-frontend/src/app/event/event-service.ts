import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { catchApiError } from '../core/api/api-error.model';
import type { EventRequestDto, EventResponseDto } from '../core/api/dtos/event.dto';
import { toEvent } from '../core/api/mappers/event.mapper';
import type { EventMock } from './event-mock.model';

export interface EventDeleteResponse {
  deleted: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class EventService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  getAllEvents(): Observable<EventMock[]> {
    return this.http
      .get<EventResponseDto[]>(`${this.baseUrl}${API_ENDPOINTS.events.root}`)
      .pipe(map((dtos) => dtos.map((dto) => toEvent(dto))), catchApiError());
  }

  getEventById(id: number): Observable<EventMock> {
    return this.http
      .get<EventResponseDto>(`${this.baseUrl}${API_ENDPOINTS.events.byId(id)}`)
      .pipe(map((dto) => toEvent(dto)), catchApiError());
  }

  createEvent(event: EventRequestDto): Observable<EventMock> {
    return this.http
      .post<EventResponseDto>(`${this.baseUrl}${API_ENDPOINTS.events.root}`, event)
      .pipe(map((dto) => toEvent(dto)), catchApiError());
  }

  updateEvent(id: number, event: EventRequestDto): Observable<EventMock> {
    return this.http
      .put<EventResponseDto>(`${this.baseUrl}${API_ENDPOINTS.events.byId(id)}`, event)
      .pipe(map((dto) => toEvent(dto)), catchApiError());
  }

  deleteEvent(id: number): Observable<EventDeleteResponse> {
    return this.http
      .delete<EventDeleteResponse>(`${this.baseUrl}${API_ENDPOINTS.events.byId(id)}`)
      .pipe(catchApiError());
  }
}
