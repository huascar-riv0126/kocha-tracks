import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { catchApiError } from '../core/api/api-error.model';
import type {
  MessageRequestDto,
  MessageResponseDto,
  MessageUpdateDto,
} from '../core/api/dtos/forum.dto';
import { toForumMessage } from '../core/api/mappers/forum.mapper';
import type { ForumMessage } from './forum-message-card/message-model';

@Injectable({
  providedIn: 'root',
})
export class MessageService {
  private readonly http = inject(HttpClient);
  private readonly rootUrl = `${environment.apiBaseUrl}${API_ENDPOINTS.messages.root}`;

  create(request: MessageRequestDto): Observable<ForumMessage> {
    return this.http
      .post<MessageResponseDto>(this.rootUrl, request)
      .pipe(map((dto) => toForumMessage(dto)), catchApiError());
  }

  getAll(): Observable<ForumMessage[]> {
    return this.http
      .get<MessageResponseDto[]>(this.rootUrl)
      .pipe(map((dtos) => dtos.map((dto) => toForumMessage(dto))), catchApiError());
  }

  getByAuthorId(authorId: number): Observable<ForumMessage[]> {
    const params = new HttpParams().set('authorId', authorId);
    return this.http
      .get<MessageResponseDto[]>(this.rootUrl, { params })
      .pipe(map((dtos) => dtos.map((dto) => toForumMessage(dto))), catchApiError());
  }

  getByConversationId(conversationId: number): Observable<ForumMessage[]> {
    const params = new HttpParams().set('conversationId', conversationId);
    return this.http
      .get<MessageResponseDto[]>(this.rootUrl, { params })
      .pipe(map((dtos) => dtos.map((dto) => toForumMessage(dto))), catchApiError());
  }

  updateContent(id: number, request: MessageUpdateDto): Observable<ForumMessage> {
    return this.http
      .patch<MessageResponseDto>(`${this.rootUrl}/${id}`, request)
      .pipe(map((dto) => toForumMessage(dto)), catchApiError());
  }

  deleteById(id: number): Observable<void> {
    return this.http.delete<void>(`${this.rootUrl}/${id}`).pipe(catchApiError());
  }
}
