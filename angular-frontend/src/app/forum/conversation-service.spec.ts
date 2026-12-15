import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type {
  ConversationRequestDto,
  ConversationResponseDto,
} from '../core/api/dtos/forum.dto';
import { ConversationService } from './conversation-service';

describe('ConversationService', () => {
  let service: ConversationService;
  let httpMock: HttpTestingController;

  const baseUrl = `${environment.apiBaseUrl}/api/v1/conversations`;
  const dto: ConversationResponseDto = {
    id: 4,
    userId: 3,
    name: 'Bache en la Av. Banzer',
    started: '2026-11-03T09:00:00',
    state: 'ACTIVE',
    approval: 5,
    disapproval: 1,
  };
  const request: ConversationRequestDto = { creatorId: 3, name: 'Bache en la Av. Banzer' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ConversationService],
    });
    service = TestBed.inject(ConversationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('creates a conversation with the request body', async () => {
    const result = firstValueFrom(service.create(request));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush(dto, { status: 201, statusText: 'Created' });

    await expect(result).resolves.toMatchObject({
      id: 4,
      title: 'Bache en la Av. Banzer',
      status: 'active',
      severity: 'low',
      commentCount: 0,
    });
  });

  it('gets all conversations mapped to ForumConversation', async () => {
    const result = firstValueFrom(service.getAll());

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush([dto]);

    await expect(result).resolves.toEqual([
      expect.objectContaining({ id: 4, title: 'Bache en la Av. Banzer' }),
    ]);
  });

  it('filters conversations by creatorId using HttpParams', async () => {
    const result = firstValueFrom(service.getByCreatorId(3));

    const req = httpMock.expectOne(`${baseUrl}?creatorId=3`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('creatorId')).toBe('3');
    req.flush([dto]);

    await expect(result).resolves.toHaveLength(1);
  });

  it('filters conversations by title using HttpParams', async () => {
    const result = firstValueFrom(service.getByTitle('Banzer'));

    const req = httpMock.expectOne(`${baseUrl}?title=Banzer`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('title')).toBe('Banzer');
    req.flush([dto]);

    await expect(result).resolves.toHaveLength(1);
  });

  it('updates the title with PATCH', async () => {
    const result = firstValueFrom(service.updateTitle(4, request));

    const req = httpMock.expectOne(`${baseUrl}/4`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(request);
    req.flush({ ...dto, name: 'Bache reparado' });

    await expect(result).resolves.toMatchObject({ title: 'Bache reparado' });
  });

  it('deletes a conversation', async () => {
    const result = firstValueFrom(service.deleteById(4));

    const req = httpMock.expectOne(`${baseUrl}/4`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });

    await expect(result).resolves.toBeNull();
  });

  it('maps a 500 to a friendly ApiError', async () => {
    const result = firstValueFrom(service.getAll());

    httpMock.expectOne(baseUrl).flush(
      { status: 500, message: 'Internal error' },
      { status: 500, statusText: 'Internal Server Error' },
    );

    await expect(result).rejects.toMatchObject({
      status: 500,
      message: expect.stringContaining('problema del servidor'),
    });
  });
});
