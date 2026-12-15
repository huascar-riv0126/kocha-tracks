import type { EventChange } from '../../../event/event-history/event-change.model';
import type { EventMock } from '../../../event/event-mock.model';
import type { Severity } from '../../../event/details-page/severity-card/severity-card';
import type { EventReport } from '../../../event/report-page/event-report.model';
import type { LatLng } from '../../../map/zones/zone.model';
import type {
  EventHistoryResponseDto,
  EventRequestDto,
  EventResponseDto,
} from '../dtos/event.dto';

/** Coordenada por defecto cuando el backend no devuelve un punto válido. */
const DEFAULT_COORDINATES: LatLng = [-17.3895, -66.1568];

function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formato exigido por `@JsonFormat` del backend: `yyyy-MM-dd'T'HH:mm:ss`. */
export function toBackendDateTime(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

function elapsedTime(started: Date | null, now: number): string {
  if (!started) return '';
  const minutes = Math.max(0, Math.floor((now - started.getTime()) / 60_000));
  if (minutes < 1) return 'hace un momento';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  return `hace ${Math.floor(hours / 24)} d`;
}

function normalizeState(state?: string | null, ended?: string | null): 'activo' | 'resuelto' {
  const value = (state ?? '').trim().toLowerCase();
  if (['resuelto', 'resolved', 'finalizado', 'finished', 'closed', 'cerrado'].includes(value)) {
    return 'resuelto';
  }
  if (ended) return 'resuelto';
  return 'activo';
}

function normalizeSeverity(grade?: string | null): Severity {
  const value = (grade ?? '').trim().toLowerCase();
  if (['high', 'alto', 'alta', 'grave'].includes(value)) return 'high';
  if (['low', 'bajo', 'baja', 'leve'].includes(value)) return 'low';
  // El backend no restringe `grade`; si no es reconocido se muestra como severidad media.
  return 'mid';
}

function toGrade(severity: Severity): string {
  return { low: 'LOW', mid: 'MEDIUM', high: 'HIGH' }[severity];
}

export function toEvent(dto: EventResponseDto, now: number = Date.now()): EventMock {
  const lat = Number(dto.point?.lat);
  const lng = Number(dto.point?.long);
  const coordinates: LatLng =
    Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : [...DEFAULT_COORDINATES];
  const started = parseDate(dto.started ?? dto.updatedAt);

  return {
    id: dto.id,
    title: dto.name?.trim() || 'Evento sin título',
    coordinates,
    state: normalizeState(dto.state, dto.ended),
    severity: normalizeSeverity(dto.grade),
    elapsedTime: elapsedTime(started, now),
    type: dto.location?.trim() || 'evento',
    location: dto.location ?? '',
    description: dto.description ?? '',
    startDate: started ?? new Date(now),
  };
}

function parseChangeContent(content: string): { before: string; after: string } {
  const match = content.match(/^De\s+(.*)\s+a\s+(.*)$/i);
  if (!match) return { before: '', after: '' };
  return { before: match[1] ?? '', after: match[2] ?? '' };
}

/** Convierte el historial del backend a filas de la historia visual del evento. */
export function toEventChanges(
  dtos: readonly EventHistoryResponseDto[],
  eventId?: number,
): EventChange[] {
  return dtos.map((dto, index) => {
    const code = (dto.change ?? '').trim().toUpperCase();
    const content = dto.content ?? '';
    const { before, after } = parseChangeContent(content);

    let type: EventChange['type'] = 'updated';
    let field = code || 'cambio';
    let title = 'Evento actualizado';

    if (code === 'EVENT_CREATED') {
      type = 'started';
      field = 'inicio';
      title = 'Evento creado';
    } else if (code === 'EVENT_DELETED') {
      type = 'finished';
      field = 'finalización';
      title = 'Evento finalizado';
    } else if (code === 'STATUS_UPDATED') {
      field = 'estado';
      title = 'Estado actualizado';
    } else if (code === 'GRADE_UPDATED') {
      field = 'severidad';
      title = 'Severidad actualizada';
    } else if (code === 'DESCRIPTION_UPDATED') {
      field = 'descripción';
      title = 'Descripción actualizada';
    }

    return {
      id: `history-${eventId ?? 'global'}-${index}`,
      version: index + 1,
      occurredAt: parseDate(dto.createdAt) ?? new Date(0),
      type,
      title,
      field,
      before,
      after,
      description: content,
    };
  });
}

/**
 * Un reporte de la página "Reportar" se envía como un evento nuevo.
 * La fuente y las notas se conservan dentro de `description` porque el
 * `EventRequestDTO` del backend no tiene esos campos.
 */
export function toEventRequest(report: EventReport, now: Date = new Date()): EventRequestDto {
  const [lat, lng] = report.location;
  const descriptionParts = [
    report.description.trim(),
    report.source?.trim() ? `Fuente: ${report.source.trim()}` : '',
    report.notes?.trim() ?? '',
  ].filter((part) => part.length > 0);

  return {
    name: report.title,
    description: descriptionParts.join(' · '),
    location: report.reference,
    point: { lat, long: lng },
    started: toBackendDateTime(now),
    state: 'ACTIVO',
    grade: toGrade(report.severity),
  };
}
