import type { LatLng, Zone, ZoneDraft, ZoneType } from '../../../map/zones/zone.model';
import type { ZoneRequestDto, ZoneResponseDto, ZoneTypeDto } from '../dtos/zone.dto';

function parseJson(value?: string | null): unknown {
  if (!value) return undefined;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return undefined;
  }
}

function isLatLng(value: unknown): value is LatLng {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number' &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1])
  );
}

function parseLatLng(value?: string | null): LatLng | undefined {
  const parsed = parseJson(value);
  return isLatLng(parsed) ? [parsed[0], parsed[1]] : undefined;
}

function parseLatLngList(value?: string | null): LatLng[] | undefined {
  const parsed = parseJson(value);
  if (!Array.isArray(parsed)) return undefined;
  const points = parsed.filter(isLatLng).map((point): LatLng => [point[0], point[1]]);
  return points.length > 0 ? points : undefined;
}

function toZoneType(value: string): ZoneType {
  const type = (value ?? '').trim().toUpperCase();
  if (type === 'POLYGON' || type === 'GEOMETRY') return 'polygon';
  return 'radio';
}

/** `ZoneResponseDTO` no trae el número de eventos activos; se muestra 0. */
export function toZone(dto: ZoneResponseDto): Zone {
  return {
    id: dto.id,
    name: dto.name,
    type: toZoneType(dto.type),
    center: parseLatLng(dto.center),
    radiusMeters: dto.radiusMeters ?? undefined,
    geometry: parseLatLngList(dto.geometry),
    activeEventsCount: 0,
  };
}

/** Serializa el borrador del mapa al formato de cadena que espera el backend. */
export function toZoneRequest(draft: ZoneDraft, userId: number): ZoneRequestDto {
  if (draft.type === 'radio') {
    return {
      userId,
      name: draft.name,
      type: 'RADIO' satisfies ZoneTypeDto,
      radiusMeters: draft.radiusMeters,
      ...(draft.center ? { center: JSON.stringify(draft.center) } : {}),
    };
  }

  return {
    userId,
    name: draft.name,
    type: 'POLYGON' satisfies ZoneTypeDto,
    geometry: JSON.stringify(draft.points),
  };
}
