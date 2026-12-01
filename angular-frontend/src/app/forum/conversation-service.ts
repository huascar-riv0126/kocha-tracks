import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { catchApiError } from '../core/api/api-error.model';
import type {
  ConversationRequestDto,
  ConversationResponseDto,
} from '../core/api/dtos/forum.dto';
import { toForumConversation } from '../core/api/mappers/forum.mapper';
import type { ForumConversation } from './forum-conversation-card/conversation-model';

@Injectable({
  providedIn: 'root',
})
export class ConversationService {
  private readonly http = inject(HttpClient);
  private readonly rootUrl = `${environment.apiBaseUrl}${API_ENDPOINTS.conversations.root}`;

  create(request: ConversationRequestDto): Observable<ForumConversation> {
    return this.http
      .post<ConversationResponseDto>(this.rootUrl, request)
      .pipe(map((dto) => toForumConversation(dto)), catchApiError());
  }

  getAll(): Observable<ForumConversation[]> {
    return this.http
      .get<ConversationResponseDto[]>(this.rootUrl)
      .pipe(map((dtos) => dtos.map((dto) => toForumConversation(dto))), catchApiError());
  }

  getByCreatorId(creatorId: number): Observable<ForumConversation[]> {
    const params = new HttpParams().set('creatorId', creatorId);
    return this.http
      .get<ConversationResponseDto[]>(this.rootUrl, { params })
      .pipe(map((dtos) => dtos.map((dto) => toForumConversation(dto))), catchApiError());
  }

  getByTitle(title: string): Observable<ForumConversation[]> {
    const params = new HttpParams().set('title', title);
    return this.http
      .get<ConversationResponseDto[]>(this.rootUrl, { params })
      .pipe(map((dtos) => dtos.map((dto) => toForumConversation(dto))), catchApiError());
  }

  updateTitle(id: number, request: ConversationRequestDto): Observable<ForumConversation> {
    return this.http
      .patch<ConversationResponseDto>(`${this.rootUrl}/${id}`, request)
      .pipe(map((dto) => toForumConversation(dto)), catchApiError());
  }

  deleteById(id: number): Observable<void> {
    return this.http.delete<void>(`${this.rootUrl}/${id}`).pipe(catchApiError());
  }
}
