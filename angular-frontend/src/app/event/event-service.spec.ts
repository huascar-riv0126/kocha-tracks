import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type { EventRequestDto, EventResponseDto } from '../core/api/dtos/event.dto';
import { EventService } from './event-service';

describe('EventService', () => {
  let service: EventService;
  let httpMock: HttpTestingController;

  const baseUrl = `${environment.apiBaseUrl}/api/v1/events`;
  const dto: EventResponseDto = {
    id: 12,
    name: 'Inundación Zona Sur',
    description: 'Calles anegadas',
    location: 'Av. Banzer',
    point: { lat: -17.4, long: -66.15 },
    started: '2026-11-03T09:00:00',
    state: 'ACTIVO',
    grade: 'HIGH',
  };
  const request: EventRequestDto = {
    name: 'Inundación Zona Sur',
    point: { lat: -17.4, long: -66.15 },
    state: 'ACTIVO',
    grade: 'HIGH',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), EventService],
    });
    service = TestBed.inject(EventService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('gets all events mapped to EventMock', async () => {
    const result = firstValueFrom(service.getAllEvents());

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush([dto]);

    await expect(result).resolves.toEqual([
      expect.objectContaining({
        id: 12,
        title: 'Inundación Zona Sur',
        coordinates: [-17.4, -66.15],
        state: 'activo',
        severity: 'high',
        type: 'Av. Banzer',
      }),
    ]);
  });

  it('gets one event by id', async () => {
    const result = firstValueFrom(service.getEventById(12));

    const req = httpMock.expectOne(`${baseUrl}/12`);
    expect(req.request.method).toBe('GET');
    req.flush(dto);

    await expect(result).resolves.toMatchObject({ id: 12, title: 'Inundación Zona Sur' });
  });

  it('creates an event with the request body', async () => {
    const result = firstValueFrom(service.createEvent(request));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush(dto, { status: 201, statusText: 'Created' });

    await expect(result).resolves.toMatchObject({ id: 12 });
  });

  it('updates an event with PUT', async () => {
    const result = firstValueFrom(service.updateEvent(12, request));

    const req = httpMock.expectOne(`${baseUrl}/12`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(request);
    req.flush(dto);

    await expect(result).resolves.toMatchObject({ id: 12 });
  });

  it('deletes an event', async () => {
    const result = firstValueFrom(service.deleteEvent(12));

    const req = httpMock.expectOne(`${baseUrl}/12`);
    expect(req.request.method).toBe('DELETE');
    req.flush({ deleted: true });

    await expect(result).resolves.toEqual({ deleted: true });
  });

  it('maps a 404 to a friendly ApiError', async () => {
    const result = firstValueFrom(service.getEventById(99));

    httpMock.expectOne(`${baseUrl}/99`).flush(
      { status: 404, message: 'Event not found' },
      { status: 404, statusText: 'Not Found' },
    );

    await expect(result).rejects.toMatchObject({
      status: 404,
      message: expect.stringContaining('No encontramos'),
    });
  });

  it('maps a 429 to a friendly ApiError', async () => {
    const result = firstValueFrom(service.getAllEvents());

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
