import { Component } from '@angular/core';
import { SuggestionForm } from './suggestion-form/suggestion-form';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  imports: [SuggestionForm, TranslocoPipe],
  selector: 'app-sources-suggestions',
  templateUrl: './sources-suggestions.html',
})
export class SourcesSuggestions {}
