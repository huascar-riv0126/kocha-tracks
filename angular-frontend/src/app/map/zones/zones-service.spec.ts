import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { ZoneRequestDto, ZoneResponseDto } from '../../core/api/dtos/zone.dto';
import { ZonesService } from './zones-service';

describe('ZonesService', () => {
  let service: ZonesService;
  let httpMock: HttpTestingController;

  const baseUrl = `${environment.apiBaseUrl}/api/v1/zones`;
  const dto: ZoneResponseDto = {
    id: 7,
    userId: 3,
    name: 'Zona Sur',
    type: 'RADIO',
    center: JSON.stringify([-17.4, -66.15]),
    radiusMeters: 1500,
    geometry: null,
  };
  const request: ZoneRequestDto = {
    userId: 3,
    name: 'Zona Sur',
    type: 'RADIO',
    center: JSON.stringify([-17.4, -66.15]),
    radiusMeters: 1500,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ZonesService],
    });
    service = TestBed.inject(ZonesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('gets all zones mapped to Zone', async () => {
    const result = firstValueFrom(service.getZones());

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush([dto]);

    await expect(result).resolves.toEqual([
      expect.objectContaining({
        id: 7,
        name: 'Zona Sur',
        type: 'radio',
        center: [-17.4, -66.15],
        radiusMeters: 1500,
        activeEventsCount: 0,
      }),
    ]);
  });

  it('gets one zone by id', async () => {
    const result = firstValueFrom(service.getZoneById(7));

    const req = httpMock.expectOne(`${baseUrl}/7`);
    expect(req.request.method).toBe('GET');
    req.flush(dto);

    await expect(result).resolves.toMatchObject({ id: 7, name: 'Zona Sur' });
  });

  it('creates a zone with the serialized request', async () => {
    const result = firstValueFrom(service.createZone(request));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush(dto, { status: 201, statusText: 'Created' });

    await expect(result).resolves.toMatchObject({ id: 7 });
  });

  it('updates a zone with PUT', async () => {
    const result = firstValueFrom(service.updateZone(7, request));

    const req = httpMock.expectOne(`${baseUrl}/7`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(request);
    req.flush(dto);

    await expect(result).resolves.toMatchObject({ id: 7 });
  });

  it('deletes a zone and returns the backend flag', async () => {
    const result = firstValueFrom(service.deleteZone(7));

    const req = httpMock.expectOne(`${baseUrl}/7`);
    expect(req.request.method).toBe('DELETE');
    req.flush({ deleted: true });

    await expect(result).resolves.toEqual({ deleted: true });
  });

  it('maps a 404 to a friendly ApiError', async () => {
    const result = firstValueFrom(service.getZoneById(99));

    httpMock.expectOne(`${baseUrl}/99`).flush(
      { status: 404, message: 'Zone not found' },
      { status: 404, statusText: 'Not Found' },
    );

    await expect(result).rejects.toMatchObject({
      status: 404,
      message: expect.stringContaining('No encontramos'),
    });
  });
});
