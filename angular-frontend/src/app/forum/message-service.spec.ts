import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type {
  MessageRequestDto,
  MessageResponseDto,
  MessageUpdateDto,
} from '../core/api/dtos/forum.dto';
import { MessageService } from './message-service';

describe('MessageService', () => {
  let service: MessageService;
  let httpMock: HttpTestingController;

  const baseUrl = `${environment.apiBaseUrl}/api/v1/conversations/messages`;
  const dto: MessageResponseDto = { id: 9, content: 'Ya fue reportado al municipio.' };
  const request: MessageRequestDto = { authorId: 3, conversationId: 4, content: 'Reporte enviado.' };
  const update: MessageUpdateDto = { content: 'Actualizado por el municipio.' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), MessageService],
    });
    service = TestBed.inject(MessageService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('creates a message with the request body', async () => {
    const result = firstValueFrom(service.create(request));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush(dto, { status: 201, statusText: 'Created' });

    await expect(result).resolves.toMatchObject({
      id: 9,
      body: 'Ya fue reportado al municipio.',
      author: 'Usuario',
      role: 'citizen',
      agreeCount: 0,
    });
  });

  it('gets all messages mapped to ForumMessage', async () => {
    const result = firstValueFrom(service.getAll());

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush([dto]);

    await expect(result).resolves.toEqual([
      expect.objectContaining({ id: 9, body: 'Ya fue reportado al municipio.' }),
    ]);
  });

  it('filters messages by authorId using HttpParams', async () => {
    const result = firstValueFrom(service.getByAuthorId(3));

    const req = httpMock.expectOne(`${baseUrl}?authorId=3`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('authorId')).toBe('3');
    req.flush([dto]);

    await expect(result).resolves.toHaveLength(1);
  });

  it('filters messages by conversationId using HttpParams', async () => {
    const result = firstValueFrom(service.getByConversationId(4));

    const req = httpMock.expectOne(`${baseUrl}?conversationId=4`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('conversationId')).toBe('4');
    req.flush([dto]);

    await expect(result).resolves.toHaveLength(1);
  });

  it('updates the content with PATCH', async () => {
    const result = firstValueFrom(service.updateContent(9, update));

    const req = httpMock.expectOne(`${baseUrl}/9`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(update);
    req.flush({ ...dto, content: update.content });

    await expect(result).resolves.toMatchObject({ body: update.content });
  });

  it('deletes a message', async () => {
    const result = firstValueFrom(service.deleteById(9));

    const req = httpMock.expectOne(`${baseUrl}/9`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });

    await expect(result).resolves.toBeNull();
  });

  it('maps a 404 to a friendly ApiError', async () => {
    const result = firstValueFrom(service.updateContent(99, update));

    httpMock.expectOne(`${baseUrl}/99`).flush(
      { status: 404, message: 'Message not found' },
      { status: 404, statusText: 'Not Found' },
    );

    await expect(result).rejects.toMatchObject({
      status: 404,
      message: expect.stringContaining('No encontramos'),
    });
  });
});
