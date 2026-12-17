import type { AppNotification, NotificationType } from '../../../notifications/notification.model';
import type { UserNotificationResponseDto } from '../dtos/notification.dto';

const CHANGE_MAP: Record<string, { type: NotificationType; title: string }> = {
  EVENT_CREATED: { type: 'new_event', title: 'Nuevo evento reportado' },
  STATUS_UPDATED: { type: 'event_update', title: 'Estado de un evento actualizado' },
  GRADE_UPDATED: { type: 'event_update', title: 'Severidad de un evento actualizada' },
  DESCRIPTION_UPDATED: { type: 'event_update', title: 'Descripción de un evento actualizada' },
  EVENT_DELETED: { type: 'event_end', title: 'Evento finalizado' },
};

export function toNotification(dto: UserNotificationResponseDto): AppNotification {
  const code = (dto.change ?? '').trim().toUpperCase();
  const mapped = CHANGE_MAP[code] ?? { type: 'event_update' as NotificationType, title: code || 'Notificación' };
  const createdAt = dto.createdAt ? new Date(dto.createdAt) : null;

  return {
    id: String(dto.notificationId),
    type: mapped.type,
    title: mapped.title,
    description: dto.content ?? '',
    read: dto.read,
    ...(dto.eventId ? { eventId: dto.eventId } : {}),
    ...(dto.zoneNames?.length ? { zoneNames: dto.zoneNames } : {}),
    ...(createdAt && !Number.isNaN(createdAt.getTime()) ? { createdAt } : {}),
  };
}
