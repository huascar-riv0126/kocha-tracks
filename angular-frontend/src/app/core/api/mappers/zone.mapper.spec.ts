import type { ZoneDraft } from '../../../map/zones/zone.model';
import type { ZoneResponseDto } from '../dtos/zone.dto';
import { toZone, toZoneRequest } from './zone.mapper';

describe('zone.mapper', () => {
  it('convierte una zona circular de cadena JSON a LatLng', () => {
    const dto: ZoneResponseDto = {
      id: 4,
      userId: 9,
      name: 'Zona Sur',
      type: 'RADIO',
      center: JSON.stringify([-17.4, -66.15]),
      radiusMeters: 1000,
    };

    const result = toZone(dto);

    expect(result).toEqual({
      id: 4,
      name: 'Zona Sur',
      type: 'radio',
      center: [-17.4, -66.15],
      radiusMeters: 1000,
      geometry: undefined,
      activeEventsCount: 0,
    });
  });

  it('convierte GEOMETRY a polígono y tolera cadenas inválidas', () => {
    const dto: ZoneResponseDto = {
      id: 5,
      userId: 9,
      name: 'Polígono',
      type: 'GEOMETRY',
      center: 'no-es-json',
      geometry: JSON.stringify([
        [-17.39, -66.15],
        [-17.38, -66.14],
      ]),
    };

    const result = toZone(dto);

    expect(result.type).toBe('polygon');
    expect(result.center).toBeUndefined();
    expect(result.geometry).toEqual([
      [-17.39, -66.15],
      [-17.38, -66.14],
    ]);
  });

  it('serializa un borrador de radio a ZoneRequestDTO', () => {
    const draft: ZoneDraft = {
      name: 'Centro',
      type: 'radio',
      radiusMeters: 800,
      center: [-17.3895, -66.1568],
    };

    expect(toZoneRequest(draft, 7)).toEqual({
      userId: 7,
      name: 'Centro',
      type: 'RADIO',
      radiusMeters: 800,
      center: '[-17.3895,-66.1568]',
    });
  });

  it('serializa un borrador de polígono a ZoneRequestDTO', () => {
    const draft: ZoneDraft = {
      name: 'Polígono',
      type: 'polygon',
      points: [
        [-17.4, -66.16],
        [-17.39, -66.15],
        [-17.38, -66.14],
      ],
    };

    expect(toZoneRequest(draft, 7)).toEqual({
      userId: 7,
      name: 'Polígono',
      type: 'POLYGON',
      geometry: '[[-17.4,-66.16],[-17.39,-66.15],[-17.38,-66.14]]',
    });
  });
});
