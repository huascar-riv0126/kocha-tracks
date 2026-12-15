import { HttpErrorResponse } from '@angular/common/http';
import { catchError, throwError, type OperatorFunction } from 'rxjs';

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiError {
  status: number;
  message: string;
  errors?: ApiFieldError[];
}

export const NETWORK_ERROR_MESSAGE =
  'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readErrors(body: Record<string, unknown>): ApiFieldError[] | undefined {
  const raw = body['errors'];
  if (!Array.isArray(raw)) return undefined;

  const errors = raw
    .filter(isRecord)
    .map((item) => ({ field: String(item['field'] ?? ''), message: String(item['message'] ?? '') }))
    .filter((item) => item.message.length > 0);

  return errors.length > 0 ? errors : undefined;
}

function readBackendMessage(body: unknown): string | undefined {
  if (isRecord(body) && typeof body['message'] === 'string' && body['message'].trim()) {
    return body['message'].trim();
  }
  if (typeof body === 'string' && body.trim()) {
    return body.trim();
  }
  return undefined;
}

/**
 * Convierte un error HTTP en un mensaje para el usuario. El backend devuelve
 * `ErrorResponse { status, message, errors }`, pero se aceptan cuerpos planos.
 */
export function mapApiError(error: HttpErrorResponse): ApiError {
  const body: unknown = error.error;
  const fieldErrors = isRecord(body) ? readErrors(body) : undefined;
  const backendMessage = readBackendMessage(body);

  let message: string;
  switch (error.status) {
    case 0:
      message = NETWORK_ERROR_MESSAGE;
      break;
    case 400:
      message = fieldErrors?.[0]?.message ?? 'Revisa los datos ingresados e inténtalo de nuevo.';
      break;
    case 404:
      message = 'No encontramos la información que buscas.';
      break;
    case 409:
      message = 'Ese registro ya existe o entró en conflicto con otro. Revisa los datos e inténtalo de nuevo.';
      break;
    case 429:
      message = 'Demasiadas peticiones. Espera un momento e inténtalo de nuevo.';
      break;
    case 500:
      message = 'Ocurrió un problema del servidor. Inténtalo de nuevo más tarde.';
      break;
    default:
      message = backendMessage ?? 'Ocurrió un error inesperado. Inténtalo de nuevo.';
  }

  return { status: error.status, message, ...(fieldErrors ? { errors: fieldErrors } : {}) };
}

/** Operador RxJS para que los servicios emitan `ApiError` en lugar de `HttpErrorResponse`. */
export function catchApiError<T>(): OperatorFunction<T, T> {
  return catchError((error: unknown) => throwError(() => mapApiError(error as HttpErrorResponse)));
}

/** Normaliza cualquier error lanzado por un servicio para convertirlo en `ApiError`. */
export function asApiError(error: unknown): ApiError {
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    'message' in error
  ) {
    return error as ApiError;
  }

  // Errores de rxjs (`timeout`, `abort`, etc.) no son HttpErrorResponse: son fallos de red.
  return { status: 0, message: NETWORK_ERROR_MESSAGE };
}

/** Clave i18n compartida para mostrar errores de API en todas las pantallas. */
export function apiErrorKey(error: ApiError | null | undefined): string {
  switch (error?.status) {
    case 0:
      return 'common.error.network';
    case 429:
      return 'common.error.429';
    case 500:
      return 'common.error.500';
    default:
      return 'common.error.unknown';
  }
}
