import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type { UserNotificationResponseDto } from '../core/api/dtos/notification.dto';
import { NotificationService } from './notification-service';

describe('NotificationService', () => {
  let service: NotificationService;
  let httpMock: HttpTestingController;

  const baseUrl = `${environment.apiBaseUrl}/api/v1/users/3/notifications`;
  const dto: UserNotificationResponseDto = {
    notificationId: 5,
    change: 'EVENT_CREATED',
    content: 'Nuevo reporte en Zona Sur',
    read: false,
    readAt: null,
    createdAt: '2026-11-03T09:00:00',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), NotificationService],
    });
    service = TestBed.inject(NotificationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('gets notifications mapped to AppNotification', async () => {
    const result = firstValueFrom(service.getByUserId(3));

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush([dto]);

    await expect(result).resolves.toEqual([
      expect.objectContaining({
        id: '5',
        type: 'new_event',
        title: 'Nuevo evento reportado',
        description: 'Nuevo reporte en Zona Sur',
        read: false,
      }),
    ]);
  });

  it('marks all notifications as read', async () => {
    const result = firstValueFrom(service.markAllAsRead(3));

    const req = httpMock.expectOne(`${baseUrl}/read`);
    expect(req.request.method).toBe('PATCH');
    req.flush(null, { status: 204, statusText: 'No Content' });

    await expect(result).resolves.toBeNull();
  });

  it('marks one notification as read', async () => {
    const result = firstValueFrom(service.markAsRead(3, 5));

    const req = httpMock.expectOne(`${baseUrl}/5/read`);
    expect(req.request.method).toBe('PATCH');
    req.flush(null, { status: 204, statusText: 'No Content' });

    await expect(result).resolves.toBeNull();
  });

  it('maps a 429 to a friendly ApiError', async () => {
    const result = firstValueFrom(service.getByUserId(3));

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
