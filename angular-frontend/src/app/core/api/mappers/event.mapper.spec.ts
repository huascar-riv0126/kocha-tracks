import type { EventReport } from '../../../event/report-page/event-report.model';
import type { EventResponseDto } from '../dtos/event.dto';
import { toBackendDateTime, toEvent, toEventChanges, toEventRequest } from './event.mapper';

describe('event.mapper', () => {
  const started = new Date(2026, 10, 3, 9, 0, 0);
  const now = new Date(2026, 10, 3, 11, 0, 0).getTime();

  it('convierte EventResponseDTO a EventMock', () => {
    const dto: EventResponseDto = {
      id: 12,
      name: 'Inundación Zona Sur',
      description: 'Calles anegadas',
      location: 'Av. Banzer',
      point: { lat: -17.4, long: -66.15 },
      started: toBackendDateTime(started),
      state: 'ACTIVO',
      grade: 'HIGH',
    };

    const result = toEvent(dto, now);

    expect(result.id).toBe(12);
    expect(result.title).toBe('Inundación Zona Sur');
    expect(result.coordinates).toEqual([-17.4, -66.15]);
    expect(result.state).toBe('activo');
    expect(result.severity).toBe('high');
    expect(result.elapsedTime).toBe('hace 2 h');
    expect(result.type).toBe('Av. Banzer');
    expect(result.location).toBe('Av. Banzer');
    expect(result.description).toBe('Calles anegadas');
    expect(result.startDate).toEqual(started);
  });

  it('aplica fallbacks para punto, severidad y estado', () => {
    const result = toEvent(
      {
        id: 1,
        name: '  ',
        point: null,
        state: 'FINISHED',
        grade: 'DESCONOCIDO',
        ended: toBackendDateTime(started),
      },
      now,
    );

    expect(result.title).toBe('Evento sin título');
    expect(result.coordinates).toEqual([-17.3895, -66.1568]);
    expect(result.state).toBe('resuelto');
    expect(result.severity).toBe('mid');
  });

  it('convierte el historial del backend a filas de la historia', () => {
    const result = toEventChanges(
      [
        { change: 'EVENT_CREATED', content: 'Se creo el evento', createdAt: '2026-11-03T09:00:00' },
        { change: 'STATUS_UPDATED', content: 'De ACTIVO a RESUELTO', createdAt: '2026-11-03T10:00:00' },
        { change: 'EVENT_DELETED', content: 'Se solicito eliminar', createdAt: '2026-11-03T11:00:00' },
      ],
      12,
    );

    expect(result.map((change) => change.type)).toEqual(['started', 'updated', 'finished']);
    expect(result[0]?.id).toBe('history-12-0');
    expect(result[1]?.before).toBe('ACTIVO');
    expect(result[1]?.after).toBe('RESUELTO');
    expect(result[1]?.version).toBe(2);
    expect(result[2]?.title).toBe('Evento finalizado');
  });

  it('convierte un reporte en EventRequestDTO', () => {
    const report: EventReport = {
      title: 'Hundimiento en la calle',
      category: 'roadblock',
      description: 'Hay un hundimiento',
      reference: 'Av. América',
      location: [-17.39, -66.16],
      severity: 'high',
      source: 'Ciudadano',
      notes: 'Evitar el carril derecho',
    };

    const result = toEventRequest(report, started);

    expect(result.name).toBe('Hundimiento en la calle');
    expect(result.point).toEqual({ lat: -17.39, long: -66.16 });
    expect(result.description).toBe(
      'Hay un hundimiento · Fuente: Ciudadano · Evitar el carril derecho',
    );
    expect(result.location).toBe('Av. América');
    expect(result.grade).toBe('HIGH');
    expect(result.state).toBe('ACTIVO');
    expect(result.started).toBe('2026-11-03T09:00:00');
  });

  it('formatea fechas sin milisegundos ni zona', () => {
    expect(toBackendDateTime(new Date(2026, 0, 2, 3, 4, 5, 999))).toBe('2026-01-02T03:04:05');
  });
});
