import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

export interface FilterOption {
  /** Texto original recibido (es lo que se emite). */
  value: string;
  /** Texto mostrado, con la primera letra en mayúscula. */
  label: string;
}

@Component({
  selector: 'app-filter',
  imports: [TranslocoPipe],
  templateUrl: './filter.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Filter {
  private readonly translocoService = inject(TranslocoService, { optional: true });

  /** Lista de palabras a mostrar como filtros. "Todos" se antepone automáticamente. */
  readonly filters = input.required<string[]>();

  /** Emite el contenido del filtro seleccionado ("Todos" para el chip inicial). */
  readonly filterChange = output<string>();

  /** null = chip "Todos". */
  protected readonly selected = signal<string | null>(null);

  protected readonly options = computed<FilterOption[]>(() =>
    this.filters().map((value) => ({
      value,
      label: value.charAt(0).toUpperCase() + value.slice(1),
    })),
  );

  protected select(value: string | null): void {
    this.selected.set(value);
    this.filterChange.emit(value ?? this.translocoService?.translate('filter.all') ?? 'filter.all');
  }
}
