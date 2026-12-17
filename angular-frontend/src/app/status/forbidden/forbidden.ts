import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  imports: [RouterLink, TranslocoPipe],
  selector: 'app-forbidden',
  templateUrl: './forbidden.html',
})
export class Forbidden {
  private readonly router = inject(Router);

  protected goBack(): void {
    if (window.navigation?.canGoBack) {
      window.navigation.back();
      return;
    }

    void this.router.navigateByUrl('/');
  }
}
