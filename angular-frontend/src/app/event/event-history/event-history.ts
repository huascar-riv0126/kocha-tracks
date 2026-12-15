import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LoadingSkeleton } from '../../shared/loading-skeleton/loading-skeleton';
import { EventChange } from './event-change.model';
import { EventChangeRow } from './event-change-row/event-change-row';

@Component({
  selector: 'app-event-history',
  imports: [EventChangeRow, LoadingSkeleton, TranslocoPipe],
  templateUrl: './event-history.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventHistory {
  readonly changes = input.required<readonly EventChange[]>();
  readonly loading = input(false);
  protected readonly ascending = signal(false);
  protected readonly sortedChanges = computed(() => {
    const direction = this.ascending() ? 1 : -1;
    return [...this.changes()].sort(
      (a, b) => direction * (a.occurredAt.getTime() - b.occurredAt.getTime()),
    );
  });

  protected toggleOrder(): void {
    this.ascending.update((value) => !value);
  }
}
