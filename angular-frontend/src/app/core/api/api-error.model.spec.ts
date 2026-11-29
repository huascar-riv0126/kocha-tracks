import { HttpErrorResponse } from '@angular/common/http';
import { apiErrorKey, asApiError, mapApiError } from './api-error.model';

function httpError(status: number, error: unknown): HttpErrorResponse {
  return new HttpErrorResponse({ status, error });
}

describe('mapApiError', () => {
  it('usa el primer error de validación del backend', () => {
    const result = mapApiError(
      httpError(400, {
        status: 400,
        message: 'Validation failed',
        errors: [{ field: 'name', message: 'El nombre es obligatorio' }],
      }),
    );

    expect(result.status).toBe(400);
    expect(result.message).toBe('El nombre es obligatorio');
    expect(result.errors).toEqual([{ field: 'name', message: 'El nombre es obligatorio' }]);
  });

  it('da un mensaje amigable para 404, 409, 429 y 500', () => {
    expect(mapApiError(httpError(404, {})).message).toContain('No encontramos');
    expect(mapApiError(httpError(409, {})).message).toContain('ya existe');
    expect(mapApiError(httpError(429, {})).message).toContain('Demasiadas peticiones');
    expect(mapApiError(httpError(500, {})).message).toContain('problema del servidor');
  });

  it('detecta errores de red y usa el mensaje del backend en códigos no previstos', () => {
    expect(mapApiError(httpError(0, {})).message).toContain('conectar');
    expect(mapApiError(httpError(418, { message: 'Solicitud especial' })).message).toBe(
      'Solicitud especial',
    );
  });

  it('acepta cuerpos de error como texto plano', () => {
    expect(mapApiError(httpError(418, 'Mensaje plano')).message).toBe('Mensaje plano');
  });
});

describe('asApiError y apiErrorKey', () => {
  it('respeta un ApiError ya emitido por un servicio', () => {
    const error = { status: 429, message: 'Demasiadas peticiones' };
    expect(asApiError(error)).toBe(error);
    expect(apiErrorKey(error)).toBe('common.error.429');
  });

  it('convierte errores desconocidos en error de red', () => {
    expect(asApiError(new Error('boom')).status).toBe(0);
    expect(apiErrorKey(asApiError(new Error('boom')))).toBe('common.error.network');
  });

  it('usa una clave genérica cuando no hay error', () => {
    expect(apiErrorKey(null)).toBe('common.error.unknown');
    expect(apiErrorKey({ status: 400, message: 'bad request' })).toBe('common.error.unknown');
  });
});
