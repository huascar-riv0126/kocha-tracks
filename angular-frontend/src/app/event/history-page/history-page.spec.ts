
import { ApplicationRef, PLATFORM_ID } from '@angular/core';
import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import {
  Router,
  provideRouter,
  withComponentInputBinding,
} from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Subject, of, throwError } from 'rxjs';
import { routes } from '../../app.routes';

import {
  EventHistoryServiceStub,
  EventServiceStub,
  SourcesServiceStub,
  getTranslocoTestingModule,
} from '@testutils/stubs';

import { EventChange } from '../event-history/event-change.model';
import { EventMock } from '../event-mock.model';
import { EventHistoryService } from '../event-history-service';
import { EventService } from '../event-service';
import { SourcesService } from '../../sources-page/sources-service';
import { Source } from '../../sources-page/source-model';
import { EventHistoryPage } from './history-page';

import es from '../../../../public/i18n/es.json';
import en from '../../../../public/i18n/en.json';

const events: EventMock[] = [
  {
    id: 1,
    title: 'Bloqueo en Av. Blanco Galindo Km 3',
    coordinates: [-17.4, -66.15],
    state: 'activo',
    severity: 'mid',
    elapsedTime: 'hace 10 min',
    type: 'Bloqueo',
    location: 'Av. Blanco Galindo Km 3',
    description: 'Tránsito interrumpido',
    startDate: new Date('2026-10-01T12:30:00-04:00'),
  },
  {
    id: 2,
    title: 'Mantenimiento en Av. América',
    coordinates: [-17.42, -66.16],
    state: 'resuelto',
    severity: 'low',
    elapsedTime: 'hace 2 h',
    type: 'Mantenimiento',
    location: 'Av. América',
    description: 'Trabajos finalizados',
    startDate: new Date('2026-10-01T09:30:00-04:00'),
  },
];

const changesByEvent: Readonly<Record<number, EventChange[]>> = {
  1: [
    {
      id: 'history-1-0',
      version: 1,
      occurredAt: new Date('2026-10-01T12:30:00-04:00'),
      type: 'started',
      title: 'Evento creado',
      field: 'inicio',
      before: '',
      after: '',
      description: 'Se registró el evento',
    },
    {
      id: 'history-1-1',
      version: 2,
      occurredAt: new Date('2026-10-01T14:30:00-04:00'),
      type: 'updated',
      title: 'Estado actualizado',
      field: 'estado',
      before: 'ACTIVO',
      after: 'RESUELTO',
      description: 'De ACTIVO a RESUELTO',
    },
  ],
  2: [
    {
      id: 'history-2-0',
      version: 1,
      occurredAt: new Date('2026-10-01T09:30:00-04:00'),
      type: 'started',
      title: 'Evento creado',
      field: 'inicio',
      before: '',
      after: '',
      description: 'Se registró el evento',
    },
    {
      id: 'history-2-1',
      version: 2,
      occurredAt: new Date('2026-10-01T14:30:00-04:00'),
      type: 'finished',
      title: 'Evento finalizado',
      field: 'finalización',
      before: 'ACTIVO',
      after: 'RESUELTO',
      description: 'De ACTIVO a RESUELTO',
    },
  ],
};

const sources: Source[] = [
  {
    id: 5,
    name: 'Unitel',
    url: 'https://unitel.bo/',
    description: 'Noticias de Bolivia',
  },
  {
    id: 3,
    name: 'Opinión',
    url: 'https://www.opinion.com.bo/cochabamba/',
    description: 'Noticias de Cochabamba',
  },
];

function configureProviders(): {
  eventService: EventServiceStub;
  historyService: EventHistoryServiceStub;
  sourcesService: SourcesServiceStub;
} {
  const eventService = new EventServiceStub();

  eventService.getEventById.mockImplementation((id: number) => {
    const event = events.find(
      (candidate) => candidate.id === id
    );

    return event
      ? of(event)
      : throwError(() => ({
          status: 404,
          message: 'No encontramos la información que buscas.',
        }));
  });

  const historyService = new EventHistoryServiceStub();

  historyService.getHistoryByEventId.mockImplementation(
    (id: number) => of(changesByEvent[id] ?? [])
  );

  const sourcesService = new SourcesServiceStub();
  sourcesService.getSources.mockReturnValue(of(sources));

  TestBed.configureTestingModule({
    imports: [
      getTranslocoTestingModule({ es, en }),
    ],
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      {
        provide: EventService,
        useValue: eventService,
      },
      {
        provide: EventHistoryService,
        useValue: historyService,
      },
      {
        provide: SourcesService,
        useValue: sourcesService,
      },
      {
        provide: PLATFORM_ID,
        useValue: 'server',
      },
    ],
  });

  return {
    eventService,
    historyService,
    sourcesService,
  };
}

describe('EventHistoryPage navigation', () => {
  let harness: RouterTestingHarness;
  let historyService: EventHistoryServiceStub;

  beforeEach(async () => {
    historyService = configureProviders().historyService;

    await TestBed.compileComponents();

    harness = await RouterTestingHarness.create();
  });

  it('opens the history of the resolved event directly', async () => {
    await harness.navigateByUrl('/evento/1/historial');

    const page = harness.routeNativeElement!;

    expect(page.tagName.toLowerCase()).toBe(
      'app-event-history-page'
    );

    expect(page.textContent).toContain(
      'Bloqueo en Av. Blanco Galindo Km 3'
    );

    expect(
      page.querySelector('app-event-history')
    ).toBeTruthy();

    expect(
      historyService.getHistoryByEventId
    ).toHaveBeenCalledWith(1);
  });

  it('shows the event summary, real sources and changes together', async () => {
    await harness.navigateByUrl('/evento/1/historial');

    const page = harness.routeNativeElement!;

    expect(
      page.querySelectorAll('app-event-change-row').length
    ).toBe(2);

    expect(
      page.querySelector('app-history-event-card')
    ).toBeTruthy();

    expect(
      page.querySelector('app-history-sources-card')
    ).toBeTruthy();

    expect(
      page.querySelector('app-history-help-card')
    ).toBeTruthy();

    expect(page.textContent).not.toContain(
      'Datos de ejemplo'
    );
  });

  it('puts sources and the help card before the timeline as in the prototype', async () => {
    await harness.navigateByUrl('/evento/1/historial');

    const page = harness.routeNativeElement!;

    const sections = Array.from(
      page.querySelectorAll(
        'app-history-event-card, ' +
        'app-history-sources-card, ' +
        'app-history-help-card, ' +
        'app-event-history'
      )
    );

    expect(
      sections.map((element) =>
        element.tagName.toLowerCase()
      )
    ).toEqual([
      'app-history-event-card',
      'app-history-sources-card',
      'app-history-help-card',
      'app-event-history',
    ]);

    expect(
      page.querySelector(
        '[data-testid="history-share-button"]'
      )
    ).toBeTruthy();

    expect(page.textContent).not.toContain(
      'Datos de ejemplo:'
    );
  });

  it('copies the current history URL when the share button is pressed', async () => {
    await harness.navigateByUrl('/evento/1/historial');

    const page = harness.routeNativeElement!;
    const browserWindow = page.ownerDocument.defaultView!;

    const originalClipboard = Object.getOwnPropertyDescriptor(
      browserWindow.navigator,
      'clipboard'
    );

    const writeText = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(
      browserWindow.navigator,
      'clipboard',
      {
        configurable: true,
        value: { writeText },
      }
    );

    try {
      const button = page.querySelector<HTMLButtonElement>(
        '[data-testid="history-share-button"]'
      )!;

      expect(button).toBeTruthy();

      button.click();

      await harness.fixture.whenStable();

      expect(writeText).toHaveBeenCalledWith(
        browserWindow.location.href
      );
    } finally {
      if (originalClipboard) {
        Object.defineProperty(
          browserWindow.navigator,
          'clipboard',
          originalClipboard
        );
      } else {
        Object.defineProperty(
          browserWindow.navigator,
          'clipboard',
          {
            configurable: true,
            value: undefined,
          }
        );
      }
    }
  });

  it('lets the user reverse the timeline chronologically', async () => {
    await harness.navigateByUrl('/evento/1/historial');

    const page = harness.routeNativeElement!;

    const titles = () =>
      Array.from(
        page.querySelectorAll('app-event-change-row h3'),
        (row) => row.textContent!.trim()
      );

    expect(titles()).toEqual([
      'Estado actualizado',
      'Evento creado',
    ]);

    page
      .querySelector<HTMLButtonElement>(
        'app-event-history button'
      )!
      .click();

    await harness.fixture.whenStable();

    expect(titles()).toEqual([
      'Evento creado',
      'Estado actualizado',
    ]);

    expect(page.textContent).toContain(
      'Más antiguos primero'
    );
  });

  it('updates the summary and changes when the event id changes', async () => {
    await harness.navigateByUrl('/evento/1/historial');
    await harness.navigateByUrl('/evento/2/historial');

    const page = harness.routeNativeElement!;

    expect(page.textContent).toContain(
      'Mantenimiento en Av. América'
    );

    expect(page.textContent).not.toContain(
      'Bloqueo en Av. Blanco Galindo'
    );

    expect(
      page.querySelector('app-event-change-row h3')!.textContent
    ).toContain('Evento finalizado');

    expect(
      historyService.getHistoryByEventId
    ).toHaveBeenCalledWith(2);
  });

  it('renders only sources returned by the API', async () => {
    await harness.navigateByUrl('/evento/1/historial');

    const sourcesCard = harness.routeNativeElement!
      .querySelector('app-history-sources-card')!;

    expect(
      sourcesCard.querySelector(
        'a[href="https://unitel.bo/"]'
      )
    ).toBeTruthy();

    expect(
      sourcesCard.querySelector(
        'a[href="https://www.opinion.com.bo/cochabamba/"]'
      )
    ).toBeTruthy();

    expect(sourcesCard.textContent).not.toContain('ATB');

    expect(
      sourcesCard.querySelector(
        'a[href="/evento/1/detalles"]'
      )
    ).toBeTruthy();
  });

  it('shows the empty state for an existing event without revisions', async () => {
    await harness.navigateByUrl('/evento/2/historial');

    const page = harness.routeNativeElement!;

    expect(page.textContent).toContain(
      'Mantenimiento en Av. América'
    );

    expect(
      page.querySelectorAll('app-event-change-row').length
    ).toBe(2);

    historyService.getHistoryByEventId.mockReturnValueOnce(
      of([])
    );

    await harness.navigateByUrl('/evento/1/historial');

    expect(
      harness.routeNativeElement!.textContent
    ).toContain('No hay cambios registrados.');

    expect(
      harness.routeNativeElement!
        .querySelectorAll('app-event-change-row').length
    ).toBe(0);
  });

  it('keeps the selected order when the page is re-rendered', async () => {
    await harness.navigateByUrl('/evento/1/historial');

    const page = harness.routeNativeElement!;

    page
      .querySelector<HTMLButtonElement>(
        'app-event-history button'
      )!
      .click();

    await harness.fixture.whenStable();

    harness.detectChanges();

    expect(page.textContent).toContain(
      'Más antiguos primero'
    );

    expect(
      Array.from(
        page.querySelectorAll('app-event-change-row h3'),
        (row) => row.textContent!.trim()
      )
    ).toEqual([
      'Evento creado',
      'Estado actualizado',
    ]);
  });

  it('opens history from event details and links back to the same event', async () => {
    await harness.navigateByUrl('/evento/2/detalles');

    const historyLink = harness.routeNativeElement!
      .querySelector<HTMLAnchorElement>(
        'a[href="/evento/2/historial"]'
      )!;

    expect(historyLink).toBeTruthy();

    historyLink.click();

    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe(
      '/evento/2/historial'
    );

    expect(
      harness.routeNativeElement!.tagName.toLowerCase()
    ).toBe('app-event-history-page');

    harness.routeNativeElement!
      .querySelector<HTMLAnchorElement>(
        'app-history-sources-card a[href="/evento/2/detalles"]'
      )!
      .click();

    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe(
      '/evento/2/detalles'
    );

    expect(
      harness.routeNativeElement!.tagName.toLowerCase()
    ).toBe('app-event-details-page');
  });

  for (const id of ['abc', '0', '999']) {
    it(`redirects an invalid or unknown event ${id} to the existing 404 page`, async () => {
      await harness.navigateByUrl(
        `/evento/${id}/historial`
      );

      expect(
        harness.routeNativeElement!.tagName.toLowerCase()
      ).toBe('app-not-found');

      expect(
        harness.routeNativeElement!.textContent
      ).toContain('Página no encontrada');

      expect(TestBed.inject(Router).url).toBe('/404');
    });
  }
});

describe('EventHistoryPage asynchronous API data', () => {
  it('keeps rendering pending until the history and sources requests finish', async () => {
    const pendingHistory = new Subject<EventChange[]>();
    const pendingSources = new Subject<Source[]>();

    const {
      historyService,
      sourcesService,
    } = configureProviders();

    historyService.getHistoryByEventId.mockReturnValueOnce(
      pendingHistory.asObservable()
    );

    sourcesService.getSources.mockReturnValueOnce(
      pendingSources.asObservable()
    );

    TestBed.configureTestingModule({
      imports: [
        getTranslocoTestingModule({ es, en }),
      ],
      providers: [
        {
          provide: PLATFORM_ID,
          useValue: 'server',
        },
      ],
    });

    await TestBed.compileComponents();

    const fixture = TestBed.createComponent(
      EventHistoryPage
    );

    fixture.componentRef.setInput(
      'event',
      events[0]
    );

    fixture.detectChanges();

    let stableWhileLoading = false;

    const stability = TestBed.inject(
      ApplicationRef
    ).isStable.subscribe((stable) => {
      stableWhileLoading = stable;
    });

    await new Promise<void>((resolve) =>
      setTimeout(resolve, 0)
    );

    const prematurelyStable = stableWhileLoading;

    pendingHistory.next(changesByEvent[1]);
    pendingHistory.complete();

    pendingSources.next(sources);
    pendingSources.complete();

    await fixture.whenStable();

    stability.unsubscribe();

    expect(prematurelyStable).toBe(false);

    expect(
      (
        fixture.nativeElement.querySelector('h1') as HTMLElement
      ).textContent?.trim()
    ).toBe('Historial del evento');

    expect(
      fixture.nativeElement
        .querySelectorAll('app-event-change-row').length
    ).toBe(2);
  });
});
