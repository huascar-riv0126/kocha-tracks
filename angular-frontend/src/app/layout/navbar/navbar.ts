import { Component, DestroyRef, DoCheck, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { BrandComponent } from '../../shared/brand/brand';
import { LanguageToggle } from '../../shared/language-toggle/language-toggle';
import { TranslocoPipe } from '@jsverse/transloco';
import { currentUser } from '../../user/user-service';
import { AuthSessionService } from '../../core/auth/auth-session.service';
import { NotificationService } from '../../notifications/notification-service';
import { catchError, of, Subscription, switchMap, timer } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  imports: [
    RouterLink,
    RouterLinkActive,
    BrandComponent,
    LanguageToggle,
    TranslocoPipe
  ],
  selector: 'app-navbar',
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar implements DoCheck {
  readonly unreadCount = signal(0);
  avatarImageFailed = false;

  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private monitoredUserId: number | null | undefined;
  private pollingSubscription?: Subscription;
  private readonly authSession = inject(AuthSessionService);
  readonly user = this.authSession.user;

  constructor() {
    this.destroyRef.onDestroy(() => this.pollingSubscription?.unsubscribe());
  }

  ngDoCheck(): void {
    const userId = this.user()?.id ?? null;
    if (userId === this.monitoredUserId) return;

    this.monitoredUserId = userId;
    this.unreadCount.set(0);
    this.pollingSubscription?.unsubscribe();
    if (userId === null) return;

    this.refreshUnreadCount(userId);
    this.pollingSubscription = timer(30_000, 30_000)
      .pipe(
        switchMap(() =>
          this.notificationService.getByUserId(userId).pipe(catchError(() => of([]))),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((notifications) => this.setUnreadCount(notifications));
  }

  private refreshUnreadCount(userId: number): void {
    this.notificationService
      .getByUserId(userId)
      .pipe(catchError(() => of([])), takeUntilDestroyed(this.destroyRef))
      .subscribe((notifications) => this.setUnreadCount(notifications));
  }

  private setUnreadCount(notifications: { read: boolean }[]): void {
    this.unreadCount.set(notifications.filter((notification) => !notification.read).length);
  }

  logout(): void {
    this.authSession.logout();
  }

  getUserInitials(): string {
    const username = this.user()?.username?.trim() ?? '';
    if (!username) return '?';
    const parts = username.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return username[0].toUpperCase();
  }

  onAvatarImageError(): void {
    this.avatarImageFailed = true;
  }

  onAvatarImageLoad(): void {
    this.avatarImageFailed = false;
  }
}
