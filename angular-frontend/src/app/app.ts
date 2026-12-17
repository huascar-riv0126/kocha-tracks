
import { afterNextRender, Component, inject, signal } from '@angular/core';
import {
  NavigationEnd,
  Router,
  RouterOutlet,
} from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';

import { Navbar } from './layout/navbar/navbar';
import { Footer } from './layout/footer/footer';
import { restoreCurrentUser, setCurrentUser } from './user/user-service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, Navbar, Footer],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  title = 'angular-frontend';

  private readonly router = inject(Router);

  readonly isStandalonePage = signal(
    this.isStandaloneUrl(this.router.url)
  );

  constructor() {
    // Restore after client hydration to keep SSR/client HTML stable.
    // Restoring earlier (during hydration) can cause a DOM mismatch and drop the session UI.
    afterNextRender(() => {
      const user = restoreCurrentUser();
      if (user) setCurrentUser(user);
    });

    this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
        ),
        takeUntilDestroyed()
      )
      .subscribe((event) => {
        this.isStandalonePage.set(
          this.isStandaloneUrl(event.urlAfterRedirects)
        );
      });
  }

  private isStandaloneUrl(url: string): boolean {
    const pathname = url.split(/[?#]/)[0];

    return (
      pathname === '/en-construccion' ||
      pathname === '/en-construccion/' ||
      pathname === '/acceso-denegado' ||
      pathname === '/acceso-denegado/'
    );
  }
}
