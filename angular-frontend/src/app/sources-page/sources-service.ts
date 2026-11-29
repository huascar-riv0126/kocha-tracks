import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { catchApiError } from '../core/api/api-error.model';
import type { SourceResponseDto } from '../core/api/dtos/source.dto';
import { toSource } from '../core/api/mappers/source.mapper';
import type { Source } from './source-model';

export type SourcePayload = Omit<SourceResponseDto, 'id'>;

@Injectable({
  providedIn: 'root',
})
export class SourcesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;
  private readonly rootUrl = `${this.baseUrl}${API_ENDPOINTS.sources.root}`;

  getSources(): Observable<Source[]> {
    return this.http
      .get<SourceResponseDto[]>(this.rootUrl)
      .pipe(map((dtos) => dtos.map((dto) => toSource(dto))), catchApiError());
  }

  getSourceById(id: number): Observable<Source> {
    return this.http
      .get<SourceResponseDto>(`${this.rootUrl}/${id}`)
      .pipe(map((dto) => toSource(dto)), catchApiError());
  }

  createSource(source: SourcePayload): Observable<Source> {
    return this.http
      .post<SourceResponseDto>(this.rootUrl, source)
      .pipe(map((dto) => toSource(dto)), catchApiError());
  }

  updateSource(id: number, source: SourcePayload): Observable<Source> {
    return this.http
      .put<SourceResponseDto>(`${this.rootUrl}/${id}`, source)
      .pipe(map((dto) => toSource(dto)), catchApiError());
  }

  deleteSource(id: number): Observable<void> {
    return this.http.delete<void>(`${this.rootUrl}/${id}`).pipe(catchApiError());
  }
}
