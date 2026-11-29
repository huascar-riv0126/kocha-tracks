import type { SourceResponseDto } from '../dtos/source.dto';
import { toSource } from './source.mapper';

describe('source.mapper', () => {
  it('convierte SourceResponseDTO a Source', () => {
    const dto: SourceResponseDto = {
      id: 1,
      name: 'Los Tiempos',
      url: 'https://www.lostiempos.com',
      description: 'Medio local',
    };

    expect(toSource(dto)).toEqual(dto);
  });

  it('usa descripción vacía cuando el backend omite el campo', () => {
    const result = toSource({
      id: 2,
      name: 'El Deber',
      url: 'https://www.eldeber.com.bo',
      description: null as unknown as string,
    });

    expect(result.description).toBe('');
  });
});
