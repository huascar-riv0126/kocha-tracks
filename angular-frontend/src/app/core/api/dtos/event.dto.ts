import { PointDto } from './common.dto';

/** Fechas con formato `yyyy-MM-dd'T'HH:mm:ss` (sin zona ni milisegundos). */
export type BackendDateTime = string;

/** `EventRequestDTO` del backend. */
export interface EventRequestDto {
  name: string;
  description?: string;
  location?: string;
  point: PointDto;
  started?: BackendDateTime;
  ended?: BackendDateTime;
  state?: string;
  grade?: string;
}

/** `EventResponseDTO` del backend (los campos nulos se omiten en la respuesta). */
export interface EventResponseDto {
  id: number;
  name: string;
  description?: string | null;
  location?: string | null;
  point?: PointDto | null;
  started?: BackendDateTime | null;
  ended?: BackendDateTime | null;
  state?: string | null;
  grade?: string | null;
  updatedAt?: BackendDateTime | null;
}

/** `EventHistoryResponseDTO` del backend. */
export interface EventHistoryResponseDto {
  change: string;
  content: string;
  createdAt: BackendDateTime;
}
