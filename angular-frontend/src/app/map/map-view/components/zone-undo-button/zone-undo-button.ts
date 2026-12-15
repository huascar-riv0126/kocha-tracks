import { Component, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-zone-undo-button',
  standalone: true,
  imports: [TranslocoPipe],
  templateUrl: './zone-undo-button.html',
})
export class ZoneUndoButtonComponent {
  readonly undo = output<void>();
}
