import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import type { EventRequestDto } from '../../core/api/dtos/event.dto';
import { EventService } from '../event-service';
import { EventMock } from '../event-mock.model';
import { EventReport } from './event-report.model';
import { EventReportService } from './event-report-service';

const report: EventReport = {
  title: 'Bloqueo en Av. Heroínas',
  category: 'roadblock',
  description: 'Bloqueo total por una marcha.',
  reference: 'Av. Heroínas y Ayacucho',
  location: [-17.3935, -66.157],
  severity: 'low',
  source: 'https://www.lostiempos.com/nota',
  notes: 'Hay desvíos por la Av. Oquendo.',
};

describe('EventReportService', () => {
  let createEvent: ReturnType<typeof vi.fn>;
  let service: EventReportService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-29T10:20:30'));

    createEvent = vi.fn(() => of({ id: 10 } as EventMock));
    TestBed.configureTestingModule({
      providers: [{ provide: EventService, useValue: { createEvent } }],
    });
    service = TestBed.inject(EventReportService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('envía el reporte como un evento nuevo usando el mapper compartido', async () => {
    await firstValueFrom(service.submitReport(report));

    expect(createEvent).toHaveBeenCalledOnce();
    expect(createEvent).toHaveBeenCalledWith({
      name: report.title,
      description:
        'Bloqueo total por una marcha. · Fuente: https://www.lostiempos.com/nota · Hay desvíos por la Av. Oquendo.',
      location: report.reference,
      point: { lat: -17.3935, long: -66.157 },
      started: '2026-11-29T10:20:30',
      state: 'ACTIVO',
      grade: 'LOW',
    } satisfies EventRequestDto);
  });

  it('propaga los errores de la API sin convertirlos en éxito', async () => {
    const apiError = { status: 429, message: 'Demasiadas peticiones' };
    createEvent.mockReturnValueOnce(throwError(() => apiError));

    await expect(firstValueFrom(service.submitReport(report))).rejects.toEqual(apiError);
  });
});
