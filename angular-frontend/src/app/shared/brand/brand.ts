import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-brand',
  standalone: true, 
  imports: [CommonModule, RouterModule, TranslocoPipe],
  templateUrl: './brand.html',
})
export class BrandComponent {
  @Input() variant: 'light' | 'dark' | 'logo-only' = 'light';
  @Input() isClickable: boolean = true;
}