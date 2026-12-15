import { Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  imports: [TranslocoPipe],
  selector: 'app-suggestion-form',
  templateUrl: './suggestion-form.html',
})
export class SuggestionForm {}
