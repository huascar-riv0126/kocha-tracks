import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { catchApiError } from '../core/api/api-error.model';
import type { UserNotificationResponseDto } from '../core/api/dtos/notification.dto';
import { toNotification } from '../core/api/mappers/notification.mapper';
import type { AppNotification } from './notification.model';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  getByUserId(userId: number): Observable<AppNotification[]> {
    return this.http
      .get<UserNotificationResponseDto[]>(
        `${this.baseUrl}${API_ENDPOINTS.users.notifications(userId)}`,
      )
      .pipe(map((dtos) => dtos.map((dto) => toNotification(dto))), catchApiError());
  }

  markAllAsRead(userId: number): Observable<void> {
    return this.http
      .patch<void>(`${this.baseUrl}${API_ENDPOINTS.users.markAllRead(userId)}`, null)
      .pipe(catchApiError());
  }

  markAsRead(userId: number, notificationId: number): Observable<void> {
    return this.http
      .patch<void>(
        `${this.baseUrl}${API_ENDPOINTS.users.markRead(userId, notificationId)}`,
        null,
      )
      .pipe(catchApiError());
  }
}
