import { Component, computed, input } from '@angular/core';

export type LoadingSkeletonVariant = 'card' | 'list' | 'text';

/**
 * Placeholder visual mientras llegan los datos. Las formas son decorativas
 * (`aria-hidden`); el estado ocupado se comunica con un `<progress>` nativo
 * indeterminado oculto visualmente pero disponible para lectores de pantalla.
 */
@Component({
  selector: 'app-loading-skeleton',
  templateUrl: './loading-skeleton.html',
  styleUrl: './loading-skeleton.css',
})
export class LoadingSkeleton {
  readonly variant = input<LoadingSkeletonVariant>('text');
  readonly lines = input(3);
  readonly label = input('Cargando contenido…');

  protected readonly lineWidths = computed(() => {
    const count = Math.max(1, this.lines());
    return Array.from({ length: count }, (_, index) =>
      index === count - 1 ? 62 : 100,
    );
  });
}
