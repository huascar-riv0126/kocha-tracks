import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type { SourceResponseDto } from '../core/api/dtos/source.dto';
import { SourcePayload, SourcesService } from './sources-service';

describe('SourcesService', () => {
  let service: SourcesService;
  let httpMock: HttpTestingController;

  const baseUrl = `${environment.apiBaseUrl}/api/v1/sources`;
  const dto: SourceResponseDto = {
    id: 1,
    name: 'Los Tiempos',
    url: 'https://www.lostiempos.com',
    description: 'Medio local',
  };
  const payload: SourcePayload = {
    name: dto.name,
    url: dto.url,
    description: dto.description,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), SourcesService],
    });
    service = TestBed.inject(SourcesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('gets sources from the API', async () => {
    const result = firstValueFrom(service.getSources());

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush([dto]);

    await expect(result).resolves.toEqual([dto]);
  });

  it('gets one source by id', async () => {
    const result = firstValueFrom(service.getSourceById(1));

    const req = httpMock.expectOne(`${baseUrl}/1`);
    expect(req.request.method).toBe('GET');
    req.flush(dto);

    await expect(result).resolves.toEqual(dto);
  });

  it('creates a source with POST', async () => {
    const result = firstValueFrom(service.createSource(payload));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(dto, { status: 201, statusText: 'Created' });

    await expect(result).resolves.toEqual(dto);
  });

  it('updates a source with PUT', async () => {
    const result = firstValueFrom(service.updateSource(1, payload));

    const req = httpMock.expectOne(`${baseUrl}/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    req.flush(dto);

    await expect(result).resolves.toEqual(dto);
  });

  it('deletes a source with DELETE', async () => {
    const result = firstValueFrom(service.deleteSource(1));

    const req = httpMock.expectOne(`${baseUrl}/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });

    await expect(result).resolves.toBeNull();
  });

  it('maps a 404 to a friendly ApiError', async () => {
    const result = firstValueFrom(service.getSourceById(99));

    httpMock.expectOne(`${baseUrl}/99`).flush(
      { status: 404, message: 'Source not found' },
      { status: 404, statusText: 'Not Found' },
    );

    await expect(result).rejects.toMatchObject({
      status: 404,
      message: expect.stringContaining('No encontramos'),
    });
  });

  it('maps a 429 to a friendly ApiError (rate limit)', async () => {
    const result = firstValueFrom(service.getSources());

    httpMock.expectOne(baseUrl).flush(
      { status: 429, message: 'Too many requests' },
      { status: 429, statusText: 'Too Many Requests' },
    );

    await expect(result).rejects.toMatchObject({
      status: 429,
      message: expect.stringContaining('Demasiadas peticiones'),
    });
  });
});
