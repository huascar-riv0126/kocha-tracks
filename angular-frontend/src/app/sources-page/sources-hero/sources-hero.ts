import { Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  imports: [TranslocoPipe],
  selector: 'app-sources-hero',
  templateUrl: './sources-hero.html',
})
export class SourcesHero {}
