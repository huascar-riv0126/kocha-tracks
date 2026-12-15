import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { NotificationService } from '../notification-service';
import { AppNotification } from '../notification.model';
import { NotificationServiceStub } from '../../testing/stubs';
import { NotificationsPage } from './notifications-page';
import { getTranslocoTestingModule } from '@testutils/stubs';

function daysAgo(days: number): Date {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - days);
  return date;
}

const API_NOTIFICATIONS: AppNotification[] = [
  {
    id: '1',
    type: 'new_event',
    title: 'Nuevo reporte de deslizamiento en la Zona Norte',
    description: 'Vecinos reportaron movimiento de tierra tras las lluvias de la mañana.',
    read: false,
    createdAt: daysAgo(0),
    zoneName: 'Zona Norte',
  },
  {
    id: '2',
    type: 'event_update',
    title: 'Actualización del bloqueo en Av. América',
    description: 'El tránsito se normaliza gradualmente en ambos sentidos.',
    read: true,
    createdAt: daysAgo(0),
    zoneName: 'Centro',
  },
  {
    id: '3',
    type: 'event_update',
    title: 'Modificación en la ruta de evacuación',
    description: 'La ruta alterna fue habilitada por Protección Civil.',
    read: false,
    createdAt: daysAgo(1),
    zoneName: 'Zona Sur',
  },
  {
    id: '4',
    type: 'new_event',
    title: 'Confirmación de reporte vecinal',
    description: 'El reporte fue verificado por la autoridad municipal.',
    read: false,
    createdAt: daysAgo(1),
    zoneName: 'Zona Oeste',
  },
  {
    id: '5',
    type: 'event_end',
    title: 'Finalización de obras en Av. Blanco Galindo',
    description: 'Los trabajos concluyeron y el tránsito fue restablecido.',
    read: true,
    createdAt: daysAgo(3),
    zoneName: 'Zona Norte',
  },
  {
    id: '6',
    type: 'event_end',
    title: 'Cierre de vía finalizado',
    description: 'La vía fue reabierta después de la inspección técnica.',
    read: false,
    createdAt: daysAgo(5),
    zoneName: 'Zona Este',
  },
];

describe('NotificationsPage', () => {
  let component: NotificationsPage;
  let fixture: ComponentFixture<NotificationsPage>;
  let notificationService: NotificationServiceStub;
  const router = { navigate: vi.fn().mockResolvedValue(true) };

  async function setup() {
    notificationService = new NotificationServiceStub();
    notificationService.getByUserId.mockReturnValue(of(API_NOTIFICATIONS.map((item) => ({ ...item }))));

    await TestBed.configureTestingModule({
      imports: [NotificationsPage, getTranslocoTestingModule()],
      providers: [
        { provide: NotificationService, useValue: notificationService },
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NotificationsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  }

  function element(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function pill(key: string): HTMLButtonElement {
    return element().querySelector(`[data-testid="filter-${key}"]`) as HTMLButtonElement;
  }

  function cardElements(): HTMLElement[] {
    return Array.from(
      element().querySelectorAll('[data-testid="notification-card"]'),
    ) as HTMLElement[];
  }

  beforeEach(async () => {
    await setup();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load notifications from the API on init', () => {
    expect(notificationService.getByUserId).toHaveBeenCalledWith(1);
    expect(component.notifications()).toHaveLength(6);
  });

  it('should render the title, every filter pill and the bulk action', () => {
    expect(
      element().querySelector('[data-testid="notifications-page-title"]')?.textContent?.trim(),
    ).toBe('notifications.page.title');

    for (const key of ['all', 'unread', 'new', 'updates', 'confirmations', 'ended']) {
      expect(pill(key)).toBeTruthy();
    }
    expect(element().querySelector('[data-testid="mark-all-read"]')?.textContent?.trim()).toBe(
      'notifications.actions.mark_all_read',
    );
    expect(cardElements()).toHaveLength(6);
  });

  it('should not duplicate the navbar or the footer inside the page', () => {
    expect(element().querySelector('app-navbar')).toBeNull();
    expect(element().querySelector('app-footer')).toBeNull();
  });

  it('should activate the "all" filter by default and delegate each selection to the list', () => {
    const filterSpy = vi.spyOn(component.notificationList(), 'filterByText');

    expect(component.activeFilter()).toBe('all');
    expect(pill('all').getAttribute('aria-pressed')).toBe('true');
    expect(pill('all').classList.contains('bg-interactive-cta')).toBe(true);

    pill('unread').click();
    fixture.detectChanges();

    expect(component.activeFilter()).toBe('unread');
    expect(pill('unread').getAttribute('aria-pressed')).toBe('true');
    expect(pill('all').classList.contains('bg-interactive-cta')).toBe(false);
    expect(filterSpy).toHaveBeenCalledWith('no leido');
  });

  it('should send the expected query for every filter pill', () => {
    const filterSpy = vi.spyOn(component.notificationList(), 'filterByText');
    const expectedQueries: Record<string, string> = {
      all: '',
      unread: 'no leido',
      new: 'nuevo',
      updates: 'actualizacion',
      confirmations: 'confirmacion',
      ended: 'finalizacion',
    };

    for (const [key, query] of Object.entries(expectedQueries)) {
      pill(key).click();
      expect(filterSpy).toHaveBeenLastCalledWith(query);
    }
  });

  it('should display only confirmations when that filter is selected', () => {
    pill('confirmations').click();
    fixture.detectChanges();

    expect(cardElements()).toHaveLength(1);
    expect(element().querySelector('[data-testid="notification-title"]')?.textContent?.trim()).toBe(
      'Confirmación de reporte vecinal',
    );
  });

  it('should delegate the loading skeleton to the notification list', async () => {
    component.loading.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(element().querySelector('[data-testid="notification-list-skeleton"]')).toBeTruthy();
    expect(cardElements()).toHaveLength(0);
  });

  it('should mark the clicked notification as read through the API', () => {
    expect(component.notifications()[0].read).toBe(false);

    cardElements()[0].click();
    fixture.detectChanges();

    expect(notificationService.markAsRead).toHaveBeenCalledWith(1, 1);
    expect(component.notifications()[0].read).toBe(true);
    expect(component.unreadCount()).toBe(3);
  });

  it('marks a zone notification read and navigates to its event details', () => {
    component.notifications.update((items) =>
      items.map((item, index) => (index === 0 ? { ...item, eventId: 42 } : item)),
    );
    fixture.detectChanges();

    cardElements()[0].click();

    expect(notificationService.markAsRead).toHaveBeenCalledWith(1, 1);
    expect(router.navigate).toHaveBeenCalledWith(['/evento', 42, 'detalles']);
    expect(component.notifications()[0].read).toBe(true);
  });

  it('should mark every notification as read through the API and disable the bulk action', () => {
    const markAllButton = element().querySelector(
      '[data-testid="mark-all-read"]',
    ) as HTMLButtonElement;

    expect(markAllButton.disabled).toBe(false);
    markAllButton.click();
    fixture.detectChanges();

    expect(notificationService.markAllAsRead).toHaveBeenCalledWith(1);
    expect(component.notifications().every((notification) => notification.read)).toBe(true);
    expect(component.unreadCount()).toBe(0);
    expect(markAllButton.disabled).toBe(true);
  });

  it('should keep the notification unread and show an error when PATCH fails', () => {
    notificationService.markAsRead.mockReturnValueOnce(
      throwError(() => ({ status: 500, message: 'Fallo del servidor' })),
    );

    cardElements()[0].click();
    fixture.detectChanges();

    expect(component.notifications()[0].read).toBe(false);
    expect(component.errorKey()).toBe('common.error.500');
    expect(element().querySelector('[data-testid="notifications-page-error"]')).toBeTruthy();
  });

  it('should announce a 429 error when the bulk PATCH is rate limited', () => {
    notificationService.markAllAsRead.mockReturnValueOnce(
      throwError(() => ({ status: 429, message: 'Demasiadas peticiones' })),
    );

    (element().querySelector('[data-testid="mark-all-read"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(component.errorKey()).toBe('common.error.429');
    expect(component.unreadCount()).toBe(4);
    expect(element().textContent).toContain('common.error.429');
  });
});
