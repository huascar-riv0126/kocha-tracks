import type { UserNotificationResponseDto } from '../dtos/notification.dto';
import { toNotification } from './notification.mapper';

describe('notification.mapper', () => {
  const base: UserNotificationResponseDto = {
    notificationId: 7,
    change: 'EVENT_CREATED',
    content: 'Se reportó una inundación',
    read: false,
    createdAt: '2026-11-03T09:00:00',
  };

  it('convierte el código EVENT_CREATED en una notificación de evento nuevo', () => {
    const result = toNotification(base);

    expect(result).toMatchObject({
      id: '7',
      type: 'new_event',
      title: 'Nuevo evento reportado',
      description: 'Se reportó una inundación',
      read: false,
    });
    expect(result.createdAt).toEqual(new Date('2026-11-03T09:00:00'));
  });

  it('mapea actualizaciones y finalización', () => {
    expect(toNotification({ ...base, change: 'DESCRIPTION_UPDATED' }).type).toBe('event_update');
    expect(toNotification({ ...base, change: 'STATUS_UPDATED' }).type).toBe('event_update');
    expect(toNotification({ ...base, change: 'EVENT_DELETED' }).type).toBe('event_end');
  });

  it('conserva códigos desconocidos como texto del título', () => {
    const result = toNotification({ ...base, change: 'NUEVO_CODIGO' });

    expect(result.type).toBe('event_update');
    expect(result.title).toBe('NUEVO_CODIGO');
  });

  it('preserves the event ID for notification navigation', () => {
    expect(toNotification({ ...base, eventId: 42 }).eventId).toBe(42);
  });

  it('maps all matching interest zone names', () => {
    expect(toNotification({ ...base, zoneNames: ['Casa', 'Trabajo'] }).zoneNames)
      .toEqual(['Casa', 'Trabajo']);
  });
});
