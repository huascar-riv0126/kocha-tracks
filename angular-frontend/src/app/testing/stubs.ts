import { vi } from 'vitest';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Source } from '../sources-page/source-model';

export class SourcesServiceStub {
  getSources = vi.fn(() => of<Source[]>([]));
}

export class StringsServiceStub {
  readonly dictionary = signal<Record<string, string>>({});
  readonly strings = this.dictionary.asReadonly();
  get = vi.fn((key: string) => this.dictionary()[key] ?? key);
}

export function getTranslocoTestingModule(langs: Record<string, any> = {}) {
  return TranslocoTestingModule.forRoot({
    langs: {
      es: {},
      en: {},
      ...langs,
    },
    translocoConfig: {
      availableLangs: ['es', 'en'],
      defaultLang: 'es',
    },
    preloadLangs: true,
  });
}