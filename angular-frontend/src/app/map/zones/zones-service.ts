import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { API_ENDPOINTS } from '../../core/api/api-endpoints';
import { catchApiError } from '../../core/api/api-error.model';
import type { ZoneRequestDto, ZoneResponseDto } from '../../core/api/dtos/zone.dto';
import { toZone } from '../../core/api/mappers/zone.mapper';
import type { Zone } from './zone.model';

export interface ZoneDeleteResponse {
  deleted: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ZonesService {
  private readonly http = inject(HttpClient);
  private readonly rootUrl = `${environment.apiBaseUrl}${API_ENDPOINTS.zones.root}`;

  getZones(): Observable<Zone[]> {
    return this.http
      .get<ZoneResponseDto[]>(this.rootUrl)
      .pipe(map((dtos) => dtos.map((dto) => toZone(dto))), catchApiError());
  }

  getZoneById(id: number): Observable<Zone> {
    return this.http
      .get<ZoneResponseDto>(`${this.rootUrl}/${id}`)
      .pipe(map((dto) => toZone(dto)), catchApiError());
  }

  createZone(request: ZoneRequestDto): Observable<Zone> {
    return this.http
      .post<ZoneResponseDto>(this.rootUrl, request)
      .pipe(map((dto) => toZone(dto)), catchApiError());
  }

  updateZone(id: number, request: ZoneRequestDto): Observable<Zone> {
    return this.http
      .put<ZoneResponseDto>(`${this.rootUrl}/${id}`, request)
      .pipe(map((dto) => toZone(dto)), catchApiError());
  }

  deleteZone(id: number): Observable<ZoneDeleteResponse> {
    return this.http
      .delete<ZoneDeleteResponse>(`${this.rootUrl}/${id}`)
      .pipe(catchApiError());
  }
}
