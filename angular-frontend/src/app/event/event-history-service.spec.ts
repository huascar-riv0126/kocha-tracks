import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type { EventHistoryResponseDto } from '../core/api/dtos/event.dto';
import { EventHistoryService } from './event-history-service';

describe('EventHistoryService', () => {
  let service: EventHistoryService;
  let httpMock: HttpTestingController;

  const baseUrl = `${environment.apiBaseUrl}/api/v1/events/history`;
  const dto: EventHistoryResponseDto = {
    change: 'STATUS_UPDATED',
    content: 'De ACTIVO a RESUELTO',
    createdAt: '2026-11-03T10:00:00',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), EventHistoryService],
    });
    service = TestBed.inject(EventHistoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('gets the global history mapped to EventChange rows', async () => {
    const result = firstValueFrom(service.getAllHistory());

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush([dto]);

    await expect(result).resolves.toEqual([
      expect.objectContaining({
        id: 'history-global-0',
        version: 1,
        type: 'updated',
        field: 'estado',
        title: 'Estado actualizado',
        before: 'ACTIVO',
        after: 'RESUELTO',
      }),
    ]);
  });

  it('gets history by event id', async () => {
    const result = firstValueFrom(service.getHistoryByEventId(12));

    const req = httpMock.expectOne(`${baseUrl}/12`);
    expect(req.request.method).toBe('GET');
    req.flush([dto]);

    await expect(result).resolves.toEqual([
      expect.objectContaining({ id: 'history-12-0', type: 'updated' }),
    ]);
  });

  it('maps a 404 to a friendly ApiError', async () => {
    const result = firstValueFrom(service.getHistoryByEventId(99));

    httpMock.expectOne(`${baseUrl}/99`).flush(
      { status: 404, message: 'History not found' },
      { status: 404, statusText: 'Not Found' },
    );

    await expect(result).rejects.toMatchObject({
      status: 404,
      message: expect.stringContaining('No encontramos'),
    });
  });

  it('maps a 429 to a friendly ApiError', async () => {
    const result = firstValueFrom(service.getAllHistory());

    httpMock.expectOne(baseUrl).flush(
      { status: 429, message: 'Rate limit' },
      { status: 429, statusText: 'Too Many Requests' },
    );

    await expect(result).rejects.toMatchObject({
      status: 429,
      message: expect.stringContaining('Demasiadas peticiones'),
    });
  });
});
