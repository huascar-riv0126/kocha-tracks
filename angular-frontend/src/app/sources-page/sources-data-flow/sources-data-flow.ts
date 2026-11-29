import { Component } from '@angular/core';
import { DataFlowGrid } from './data-flow-grid/data-flow-grid';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  imports: [DataFlowGrid, TranslocoPipe],
  selector: 'app-sources-data-flow',
  templateUrl: './sources-data-flow.html',
})
export class SourcesDataFlow {}
