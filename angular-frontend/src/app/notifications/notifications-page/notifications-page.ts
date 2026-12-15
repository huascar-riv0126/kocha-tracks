import { NgClass } from '@angular/common';
import { Router } from '@angular/router';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { apiErrorKey, asApiError, ApiError } from '../../core/api/api-error.model';
import { TranslocoPipe } from '@jsverse/transloco';
import { NotificationService } from '../notification-service';
import { NotificationList } from '../notification-list/notification-list';
import { AppNotification } from '../notification.model';
import { currentUser } from '../../user/user-service';

export type NotificationFilterKey =
  | 'all'
  | 'unread'
  | 'new'
  | 'updates'
  | 'confirmations'
  | 'ended';

export interface NotificationFilter {
  key: NotificationFilterKey;
  labelKey: string;
}

const FILTER_QUERIES: Record<NotificationFilterKey, string> = {
  all: '',
  unread: 'no leido',
  new: 'nuevo',
  updates: 'actualizacion',
  confirmations: 'confirmacion',
  ended: 'finalizacion',
};

/** Fallback while there is no authenticated session. */
const DEFAULT_USER_ID = 1;

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [NgClass, NotificationList, TranslocoPipe],
  templateUrl: './notifications-page.html',
})
export class NotificationsPage {
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);

  readonly notificationList = viewChild.required(NotificationList);

  readonly activeFilter = signal<NotificationFilterKey>('all');
  readonly notifications = signal<AppNotification[]>([]);
  readonly loading = signal(true);
  readonly mutating = signal(false);
  readonly requestError = signal<ApiError | null>(null);

  readonly filters: NotificationFilter[] = [
    { key: 'all', labelKey: 'notifications.filter.all' },
    { key: 'unread', labelKey: 'notifications.filter.unread' },
    { key: 'new', labelKey: 'notifications.filter.new' },
    { key: 'updates', labelKey: 'notifications.filter.updates' },
    { key: 'confirmations', labelKey: 'notifications.filter.confirmations' },
    { key: 'ended', labelKey: 'notifications.filter.ended' },
  ];

  readonly activePillClass = 'bg-interactive-cta text-white';
  readonly inactivePillClass =
    'bg-surface border border-border-default text-txt-secondary hover:bg-neutral-50';

  readonly unreadCount = computed(
    () => this.notifications().filter((notification) => !notification.read).length,
  );

  readonly errorKey = computed(() => {
    const error = this.requestError();
    return error ? apiErrorKey(error) : null;
  });

  constructor() {
    this.load();
  }

  selectFilter(key: NotificationFilterKey): void {
    this.activeFilter.set(key);
    this.notificationList().filterByText(FILTER_QUERIES[key]);
  }

  onCardClick(notification: AppNotification): void {
    if (!notification.read) this.markAsRead(notification);
    if (notification.eventId) {
      void this.router.navigate(['/evento', notification.eventId, 'detalles']);
    }
  }

  markAllAsRead(): void {
    if (this.mutating() || this.unreadCount() === 0) return;

    this.mutating.set(true);
    this.requestError.set(null);
    this.notificationService.markAllAsRead(this.userId()).subscribe({
      next: () => {
        this.notifications.update((items) => items.map((item) => ({ ...item, read: true })));
        this.mutating.set(false);
      },
      error: (error: unknown) => {
        this.mutating.set(false);
        this.requestError.set(asApiError(error));
      },
    });
  }

  private load(): void {
    this.loading.set(true);
    this.requestError.set(null);
    this.notificationService.getByUserId(this.userId()).subscribe({
      next: (notifications) => {
        this.notifications.set(notifications);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.requestError.set(asApiError(error));
        this.loading.set(false);
      },
    });
  }

  private markLocally(id: string): void {
    this.notifications.update((items) =>
      items.map((item) => (item.id === id ? { ...item, read: true } : item)),
    );
  }

  private markAsRead(notification: AppNotification): void {
    this.requestError.set(null);
    this.markLocally(notification.id);
    this.notificationService.markAsRead(this.userId(), Number(notification.id)).subscribe({
      error: (error: unknown) => {
        this.notifications.update((items) =>
          items.map((item) => (item.id === notification.id ? { ...item, read: false } : item)),
        );
        this.requestError.set(asApiError(error));
      },
    });
  }

  private userId(): number {
    return currentUser()?.id ?? DEFAULT_USER_ID;
  }
}
