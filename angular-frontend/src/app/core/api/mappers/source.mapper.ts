import type { Source } from '../../../sources-page/source-model';
import type { SourceResponseDto } from '../dtos/source.dto';

export function toSource(dto: SourceResponseDto): Source {
  return {
    id: dto.id,
    name: dto.name,
    url: dto.url,
    description: dto.description ?? '',
  };
}
