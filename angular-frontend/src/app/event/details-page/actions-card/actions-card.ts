import { Component } from '@angular/core';
import { Button } from '../../../shared/button/button';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  imports: [Button, TranslocoPipe],
  selector: 'app-actions-card',
  templateUrl: './actions-card.html',
})
export class ActionsCard {}
