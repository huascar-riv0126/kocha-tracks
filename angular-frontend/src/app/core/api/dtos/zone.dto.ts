/** Valores aceptados por `ZoneService.validateRequest` del backend. */
export type ZoneTypeDto = 'RADIO' | 'CIRCULAR' | 'POLYGON' | 'GEOMETRY';

/** `ZoneRequestDTO` del backend. `center`/`geometry` son cadenas (JSON). */
export interface ZoneRequestDto {
  userId: number;
  name: string;
  type: ZoneTypeDto;
  center?: string;
  radiusMeters?: number;
  geometry?: string;
}

/** `ZoneResponseDTO` del backend. */
export interface ZoneResponseDto {
  id: number;
  userId: number;
  name: string;
  type: string;
  center?: string | null;
  radiusMeters?: number | null;
  geometry?: string | null;
}
