import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { COCHABAMBA_CENTER, COCHABAMBA_ZOOM, MapView, OSM_TILE_URL } from './map-view';
import { EventService } from '../../event/event-service';
import { EventMock } from '../../event/event-mock.model';
import { getTranslocoTestingModule } from '@testutils/stubs';

const {
  mapMock,
  markerMock,
  popupMock,
  leafletApi,
  leafletModule,
  getPopupElement,
  resetLeafletMock,
} = vi.hoisted(() => {
  let popupElement: HTMLElement | undefined;

  const markerMock = {
    addTo: vi.fn().mockReturnThis(),
    bindPopup: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
    openPopup: vi.fn(),
    setLatLng: vi.fn().mockReturnThis(),
    remove: vi.fn(),
  };

  const mapMock = {
    setView: vi.fn().mockReturnThis(),
    invalidateSize: vi.fn(),
    remove: vi.fn(),
    on: vi.fn().mockReturnThis(),
  };

  const popupMock = {
    setLatLng: vi.fn().mockReturnThis(),
    setContent: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    openOn: vi.fn().mockReturnThis(),
    close: vi.fn(),
    getElement: vi.fn(() => {
      if (!popupElement) {
        popupElement = document.createElement('div');
        popupElement.innerHTML = '<button class="zone-undo-btn">Deshacer</button>';
      }
      return popupElement;
    }),
  };

  const zoneLayerMock = {
    addTo: vi.fn().mockReturnThis(),
    clearLayers: vi.fn(),
  };

  const layerMock = () => ({ addTo: vi.fn().mockReturnThis() });

  const leafletApi = {
    map: vi.fn(() => mapMock),
    tileLayer: vi.fn(() => ({ addTo: vi.fn() })),
    circleMarker: vi.fn(() => markerMock),
    circle: vi.fn(layerMock),
    polygon: vi.fn(layerMock),
    polyline: vi.fn(layerMock),
    layerGroup: vi.fn(() => zoneLayerMock),
    popup: vi.fn(() => popupMock),
  };

  const leafletModule = Object.assign({}, leafletApi, { default: leafletApi });

  return {
    mapMock,
    markerMock,
    popupMock,
    leafletApi,
    leafletModule,
    getPopupElement: () => popupElement,
    resetLeafletMock: () => {
      popupElement = undefined;
    },
  };
});

vi.mock('leaflet', () => leafletModule);

describe('MapView', () => {
  let component: MapView;
  let fixture: ComponentFixture<MapView>;

  const eventServiceMock = {
    getEvents: () => [
      { id: 1, title: 'Evento 1', state: 'activo', coordinates: [-17.38, -66.15] },
      { id: 2, title: 'Evento 2', state: 'finalizado', coordinates: [-17.39, -66.16] },
    ],
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    resetLeafletMock();

    await TestBed.configureTestingModule({
      imports: [MapView, getTranslocoTestingModule()],
      providers: [
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
        {
          provide: EventService,
          useValue: {
            getAllEvents: () => of(eventServiceMock.getEvents() as EventMock[]),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MapView);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Espera a que termine el ngAfterViewInit asíncrono (import dinámico)
    await vi.waitFor(() => expect(leafletApi.map).toHaveBeenCalled());
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the map canvas for Leaflet tiles', () => {
    const canvas: HTMLElement | null = fixture.nativeElement.querySelector(
      '[data-testid="map-canvas"]',
    );
    expect(canvas).toBeTruthy();
    expect(canvas?.getAttribute('id')).toBe('map');
  });

  it('should initialize the map centered on Cochabamba', () => {
    expect(mapMock.setView).toHaveBeenCalledWith(COCHABAMBA_CENTER, COCHABAMBA_ZOOM);
    expect(leafletApi.tileLayer).toHaveBeenCalledWith(
      OSM_TILE_URL,
      expect.objectContaining({ maxZoom: 19 }),
    );
  });

  it('should render one marker per event with the right color', () => {
    expect(leafletApi.circleMarker).toHaveBeenCalledTimes(2);
    expect(leafletApi.circleMarker).toHaveBeenNthCalledWith(
      1,
      [-17.38, -66.15],
      expect.objectContaining({ fillColor: '#ef4444' }), // activo
    );
    expect(leafletApi.circleMarker).toHaveBeenNthCalledWith(
      2,
      [-17.39, -66.16],
      expect.objectContaining({ fillColor: '#22c55e' }), // otro estado
    );
  });

  it('should remove the map on destroy', () => {
    fixture.destroy();
    expect(mapMock.remove).toHaveBeenCalled();
  });

  it('should expose no GPS tracking API', () => {
    expect('geolocation' in component).toBe(false);
    expect('locate' in component).toBe(false);
  });

  it('should bind each marker popup as an element (not an HTML string)', () => {
    const bindPopupCalls = markerMock.bindPopup.mock.calls;
    expect(bindPopupCalls.length).toBe(2);
    bindPopupCalls.forEach(([content]) => {
      expect(content).toBeInstanceOf(HTMLElement);
      expect((content as HTMLElement).querySelector('.marker-popup')).toBeTruthy();
    });

    expect(fixture.nativeElement.querySelector('app-marker-popup')).toBeNull();
    expect(document.body.querySelector('app-marker-popup')).toBeNull();
  });

  it('should apply embedded class when embedded input is true', () => {
    fixture.componentRef.setInput('embedded', true);
    fixture.detectChanges();
    const section = fixture.nativeElement.querySelector('.map-page');
    expect(section.classList.contains('embedded')).toBe(true);
  });

  it('should draw a radio zone as a circle with its radius', async () => {
    fixture.componentRef.setInput('zoneOverlays', [
      { id: 1, type: 'radio', center: [-17.38, -66.15], radiusMeters: 1000 },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(leafletApi.circle).toHaveBeenCalledWith(
      [-17.38, -66.15],
      expect.objectContaining({ radius: 1000 }),
    );
  });

  it('should tolerate an absent zones overlay input', async () => {
    fixture.componentRef.setInput('zoneOverlays', undefined);
    expect(() => fixture.detectChanges()).not.toThrow();
    await fixture.whenStable();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should draw a closed polygon when there are 3 or more points', async () => {
    const triangle = [
      [-17.3895, -66.1568],
      [-17.39, -66.157],
      [-17.389, -66.155],
    ];
    fixture.componentRef.setInput('zoneOverlays', [{ id: 2, type: 'polygon', points: triangle }]);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(leafletApi.polygon).toHaveBeenCalledWith(triangle, expect.anything());
  });

  it('should draw a polyline while the polygon has fewer than 3 points', async () => {
    const points = [
      [-17.3895, -66.1568],
      [-17.39, -66.157],
    ];
    fixture.componentRef.setInput('zoneOverlays', [
      { id: 'draft', type: 'polygon', points, draft: true },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(leafletApi.polyline).toHaveBeenCalledWith(points, expect.anything());
    expect(leafletApi.polygon).not.toHaveBeenCalled();
  });

  it('should emit map clicks only when zone interaction is enabled', () => {
    const clickCall = mapMock.on.mock.calls.find(([name]) => name === 'click');
    const handler = clickCall![1];
    const emitSpy = vi.spyOn(component.mapClick, 'emit');

    handler({ latlng: { lat: -17.4, lng: -66.1 } });
    expect(emitSpy).not.toHaveBeenCalled();

    fixture.componentRef.setInput('zoneInteractive', true);
    fixture.detectChanges();

    handler({ latlng: { lat: -17.4, lng: -66.1 } });
    expect(emitSpy).toHaveBeenCalledWith([-17.4, -66.1]);
  });

  it('should open an undo popup on the last draft point', async () => {
    fixture.componentRef.setInput('zoneInteractive', true);
    fixture.componentRef.setInput('zoneOverlays', [
      {
        id: 'draft',
        type: 'polygon',
        points: [
          [-17.3895, -66.1568],
          [-17.39, -66.157],
        ],
        draft: true,
      },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(popupMock.setLatLng).toHaveBeenCalledWith([-17.39, -66.157]);
    expect(popupMock.setContent).toHaveBeenCalled();
    expect(popupMock.openOn).toHaveBeenCalledWith(mapMock);

    const content = popupMock.setContent.mock.calls[0][0];
    expect(content).toBeInstanceOf(HTMLElement);
    expect(content.querySelector('.zone-undo-btn')).toBeTruthy();

    expect(fixture.nativeElement.querySelector('app-zone-undo-button')).toBeNull();
    expect(document.body.querySelector('app-zone-undo-button')).toBeNull();
  });

  it('should emit undoPoint when the undo button is clicked', async () => {
    fixture.componentRef.setInput('zoneInteractive', true);
    fixture.componentRef.setInput('zoneOverlays', [
      {
        id: 'draft',
        type: 'polygon',
        points: [
          [-17.3895, -66.1568],
          [-17.39, -66.157],
        ],
        draft: true,
      },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();

    const emitSpy = vi.spyOn(component.undoPoint, 'emit');
    const content = popupMock.setContent.mock.calls[0][0] as HTMLElement;
    (content.querySelector('.zone-undo-btn') as HTMLElement).click();
    expect(emitSpy).toHaveBeenCalled();
  });
});

describe('MapView - selección de ubicación (UH-55)', () => {
  let component: MapView;
  let fixture: ComponentFixture<MapView>;

  const eventServiceMock = {
    getEvents: () => [{ id: 1, title: 'Evento 1', state: 'activo', coordinates: [-17.38, -66.15] }],
  };

  const createMap = async (inputs: Record<string, unknown> = {}) => {
    fixture = TestBed.createComponent(MapView);
    component = fixture.componentInstance;
    Object.entries(inputs).forEach(([key, value]) => fixture.componentRef.setInput(key, value));
    fixture.detectChanges();
    await vi.waitFor(() => expect(leafletApi.map).toHaveBeenCalled());
  };

  const clickMap = (lat: number, lng: number) => {
    mapMock.on.mock.calls
      .filter(([name]) => name === 'click')
      .forEach(([, handler]) => {
        (handler as (event: { latlng: { lat: number; lng: number } }) => void)({
          latlng: { lat, lng },
        });
      });
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    resetLeafletMock();

    await TestBed.configureTestingModule({
      imports: [MapView, getTranslocoTestingModule()],
      providers: [
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
        {
          provide: EventService,
          useValue: {
            getAllEvents: () => of(eventServiceMock.getEvents() as EventMock[]),
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    fixture?.destroy();
  });

  it('should keep rendering event markers by default', async () => {
    await createMap();
    expect(leafletApi.circleMarker).toHaveBeenCalledTimes(1);
  });

  it('should render event markers when the router sets showEvents to undefined (/map)', async () => {
    await createMap({ showEvents: undefined });
    expect(leafletApi.circleMarker).toHaveBeenCalledTimes(1);
  });

  it('should not render event markers when showEvents is false', async () => {
    await createMap({ showEvents: false });
    expect(leafletApi.circleMarker).not.toHaveBeenCalled();
  });

  it('should not emit selected coordinates when selection is not used', async () => {
    await createMap({ showEvents: false });
    const emitted: unknown[] = [];
    component.locationSelect.subscribe((point) => emitted.push(point));

    clickMap(-17.4, -66.1);

    expect(emitted).toEqual([]);
  });

  it('should emit the clicked coordinates when selectable is true', async () => {
    await createMap({ showEvents: false, selectable: true });
    const emitted: unknown[] = [];
    component.locationSelect.subscribe((point) => emitted.push(point));

    clickMap(-17.4, -66.1);

    expect(emitted).toEqual([[-17.4, -66.1]]);
  });

  it('should stop emitting coordinates when selectable is turned off', async () => {
    await createMap({ showEvents: false, selectable: true });
    const emitted: unknown[] = [];
    component.locationSelect.subscribe((point) => emitted.push(point));

    fixture.componentRef.setInput('selectable', false);
    fixture.detectChanges();
    clickMap(-17.4, -66.1);

    expect(emitted).toEqual([]);
  });

  it('should start emitting coordinates when selectable is turned on later', async () => {
    await createMap({ showEvents: false });
    const emitted: unknown[] = [];
    component.locationSelect.subscribe((point) => emitted.push(point));

    fixture.componentRef.setInput('selectable', true);
    fixture.detectChanges();
    clickMap(-17.42, -66.13);

    expect(emitted).toEqual([[-17.42, -66.13]]);
  });

  it('should draw, move and remove the selected location marker', async () => {
    await createMap({ showEvents: false, selectedLocation: [-17.4, -66.1] });
    expect(leafletApi.circleMarker).toHaveBeenCalledWith(
      [-17.4, -66.1],
      expect.objectContaining({ className: 'selected-location-marker' }),
    );

    fixture.componentRef.setInput('selectedLocation', [-17.41, -66.12]);
    fixture.detectChanges();
    expect(markerMock.setLatLng).toHaveBeenCalledWith([-17.41, -66.12]);

    fixture.componentRef.setInput('selectedLocation', null);
    fixture.detectChanges();
    expect(markerMock.remove).toHaveBeenCalled();
  });

  it('should show the selection cursor only while selectable is true', async () => {
    await createMap({ showEvents: false, selectable: true });
    const canvas: HTMLElement = fixture.nativeElement.querySelector('[data-testid="map-canvas"]');
    expect(canvas.classList.contains('map-selectable')).toBe(true);

    fixture.componentRef.setInput('selectable', false);
    fixture.detectChanges();
    expect(canvas.classList.contains('map-selectable')).toBe(false);
  });
});
