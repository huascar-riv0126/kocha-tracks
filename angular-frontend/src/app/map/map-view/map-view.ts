import {
  AfterViewInit,
  ApplicationRef,
  Component,
  computed,
  createComponent,
  effect,
  EnvironmentInjector,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  PLATFORM_ID,
  signal,
  type ComponentRef,
  type Type,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { TranslocoPipe } from '@jsverse/transloco';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import type * as Leaflet from 'leaflet';
import { apiErrorKey, ApiError, asApiError } from '../../core/api/api-error.model';
import { EventService } from '../../event/event-service';
import { EventMock } from '../../event/event-mock.model';
import type { LatLng, ZoneMapOverlay } from '../zones/zone.model';
import { SidebarReportsComponent } from './components/sidebar-reports/sidebar-reports';
import { MarkerPopupComponent } from './components/marker-popup/marker-popup';
import { ZoneUndoButtonComponent } from './components/zone-undo-button/zone-undo-button';

export const COCHABAMBA_CENTER: [number, number] = [-17.3895, -66.1568];
export const COCHABAMBA_ZOOM = 14;
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

const ZONE_COLOR = '#f97316';
const ZONE_FILL_COLOR = '#f97316';

@Component({
  selector: 'app-map-view',
  standalone: true,
  imports: [
    CommonModule,
    SidebarReportsComponent,
    RouterLink,
    TranslocoPipe,
  ],
  templateUrl: './map-view.html',
  styleUrl: './map-view.css',
})
export class MapView implements OnInit, AfterViewInit, OnDestroy {
  readonly mapId = input<string>('map');
  readonly embedded = input<boolean>(false);
  readonly zoneOverlays = input<ZoneMapOverlay[], ZoneMapOverlay[] | null | undefined>([], {
    transform: (overlays) => overlays ?? [],
  });
  readonly zoneInteractive = input<boolean>(false);
  /**
   * Muestra los marcadores de eventos. Por defecto se mantienen como antes.
   * Cuando el mapa es la página de una ruta (/map), el router asigna `undefined`
   * a las entradas que no vienen en la URL; en ese caso también se muestran.
   */
  readonly showEvents = input<boolean, boolean | undefined>(true, {
    transform: (value: boolean | undefined) => value ?? true,
  });
  /** Permite elegir un punto haciendo clic en el mapa (UH-55). */
  readonly selectable = input<boolean>(false);
  /** Punto seleccionado que se marca en el mapa (UH-55). */
  readonly selectedLocation = input<LatLng | null>(null);

  readonly mapClick = output<LatLng>();
  readonly undoPoint = output<void>();
  /** Emite las coordenadas del clic cuando `selectable` está activo (UH-55). */
  readonly locationSelect = output<LatLng>();

  private map?: Leaflet.Map;
  private leaflet?: typeof Leaflet;
  private zoneLayer?: Leaflet.LayerGroup;
  private undoPopup?: Leaflet.Popup;
  private destroyed = false;
  private resizeObserver?: ResizeObserver;
  private markersMap: Map<number, Leaflet.CircleMarker> = new Map();
  private popupRefs: Map<number, ComponentRef<MarkerPopupComponent>> = new Map();
  private undoRef?: ComponentRef<ZoneUndoButtonComponent>;
  private selectionMarker?: Leaflet.CircleMarker;
  private selectionClickEnabled = false;

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly eventService = inject(EventService);
  private readonly environmentInjector = inject(EnvironmentInjector);
  private readonly applicationRef = inject(ApplicationRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly eventSubscription = new Subscription();

  /** `null` significa "todavía no cargado"; `[]` es una respuesta válida y vacía. */
  readonly events = signal<readonly EventMock[] | null>(null);
  readonly eventsLoading = signal(false);
  readonly eventsError = signal<ApiError | null>(null);
  readonly eventsErrorKey = computed(() =>
    this.eventsError() ? apiErrorKey(this.eventsError()) : null,
  );
  private pendingEventId: number | null = null;

  constructor() {
    effect(() => {
      const overlays = this.zoneOverlays();
      const interactive = this.zoneInteractive();
      if (!this.leaflet || !this.map) return;
      this.renderZoneOverlays(overlays, interactive);
    });
    effect(() => {
      const events = this.events();
      if (!this.leaflet || !this.map) return;
      this.renderMarkers(this.leaflet, this.map, events ?? []);
    });
    effect(() => this.syncSelectionMarker(this.selectedLocation()));
    effect(() => this.syncSelectableCursor(this.selectable()));
  }

  ngOnInit(): void {
    this.eventSubscription.add(
      this.route.queryParamMap.subscribe((params) => {
        const value = Number(params.get('eventId'));
        this.pendingEventId = Number.isSafeInteger(value) && value > 0 ? value : null;
        this.focusPendingEvent();
      }),
    );
    // El mapa embebido del formulario no necesita eventos y SSR no debe llamar a la API.
    if (!this.isBrowser || !this.showEvents()) return;

    this.eventsLoading.set(true);
    this.eventSubscription.add(
      this.eventService.getAllEvents().subscribe({
        next: (events) => {
          this.events.set(events);
          this.eventsLoading.set(false);
          this.focusPendingEvent();
        },
        error: (error: unknown) => {
          this.eventsError.set(asApiError(error));
          this.eventsLoading.set(false);
        },
      }),
    );
  }

  /**
   * Crea un componente para usar como contenido de un popup de Leaflet sin insertarlo
   * en el DOM: `createComponent()` devuelve un host suelto que Leaflet moverá al popup.
   */
  private createPopupComponent<T>(component: Type<T>): ComponentRef<T> {
    const ref = createComponent(component, { environmentInjector: this.environmentInjector });
    this.applicationRef.attachView(ref.hostView);
    return ref;
  }

  private destroyPopupComponent<T>(ref: ComponentRef<T>): void {
    this.applicationRef.detachView(ref.hostView);
    ref.destroy();
  }

  async ngAfterViewInit(): Promise<void> {
    if (!this.isBrowser) return;

    const leafletModule = await import('leaflet');
    const L = ((leafletModule as any).default ?? leafletModule) as typeof Leaflet;

    if (this.destroyed) return;

    const host = document.getElementById(this.mapId());
    if (!host) return;

    this.map?.remove();
    this.map = undefined;
    this.markersMap.clear();
    this.zoneLayer = undefined;
    this.undoPopup = undefined;
    this.selectionMarker = undefined;
    this.selectionClickEnabled = false;
    this.closeUndoPopup();

    if ((host as HTMLElement & { _leaflet_id?: unknown })._leaflet_id !== undefined) {
      host.innerHTML = '';
      delete (host as HTMLElement & { _leaflet_id?: unknown })._leaflet_id;
    }

    const map = L.map(host, { zoomControl: true, attributionControl: true });
    map.setView(COCHABAMBA_CENTER, COCHABAMBA_ZOOM);
    L.tileLayer(OSM_TILE_URL, { maxZoom: 19, attribution: OSM_ATTRIBUTION }).addTo(map);
    map.invalidateSize();
    this.map = map;
    this.leaflet = L;
    this.focusPendingEvent();

    window.setTimeout(() => map.invalidateSize(), 100);
    window.setTimeout(() => map.invalidateSize(), 500);
    if (typeof ResizeObserver !== 'undefined') {
      let scheduled = false;
      this.resizeObserver = new ResizeObserver(() => {
        if (scheduled || this.destroyed) return;
        scheduled = true;
        window.requestAnimationFrame(() => {
          scheduled = false;
          if (!this.destroyed) map.invalidateSize();
        });
      });
      this.resizeObserver.observe(host);
    }

    map.on('click', (event: Leaflet.LeafletMouseEvent) => {
      if (!this.zoneInteractive()) return;
      this.mapClick.emit([event.latlng.lat, event.latlng.lng]);
    });

    if (this.showEvents()) {
      this.renderMarkers(L, map, this.events() ?? []);
    }
    this.renderZoneOverlays(this.zoneOverlays(), this.zoneInteractive());
    this.syncSelectionMarker(this.selectedLocation());
    this.syncSelectableCursor(this.selectable());
  }

  /** Crea, mueve o quita el marcador del punto seleccionado en el reporte. */
  private syncSelectionMarker(location: LatLng | null): void {
    const L = this.leaflet;
    const map = this.map;
    if (!L || !map) return;

    if (!location) {
      this.selectionMarker?.remove();
      this.selectionMarker = undefined;
      return;
    }

    if (this.selectionMarker) {
      this.selectionMarker.setLatLng(location);
      return;
    }

    this.selectionMarker = L.circleMarker(location, {
      radius: 10,
      weight: 3,
      opacity: 1,
      fillOpacity: 1,
      className: 'selected-location-marker',
    }).addTo(map);
  }

  /** Muestra el cursor de selección y escucha clics mientras se puede elegir un punto. */
  private syncSelectableCursor(selectable: boolean): void {
    if (!this.isBrowser) return;
    document.getElementById(this.mapId())?.classList.toggle('map-selectable', selectable);
    if (selectable) this.enableSelectionClick();
  }

  /**
   * El mapa solo registra el listener de selección cuando una página lo activa,
   * así las páginas que no la usan (/map, Zonas, landing) se comportan igual.
   */
  private enableSelectionClick(): void {
    const map = this.map;
    if (!map || this.selectionClickEnabled) return;
    this.selectionClickEnabled = true;
    map.on('click', (event: Leaflet.LeafletMouseEvent) => {
      if (!this.selectable()) return;
      this.locationSelect.emit([event.latlng.lat, event.latlng.lng]);
    });
  }

  private renderZoneOverlays(overlays: ZoneMapOverlay[] | null | undefined, interactive: boolean): void {
    const L = this.leaflet;
    const map = this.map;
    if (!L || !map) return;

    this.closeUndoPopup();

    if (!this.zoneLayer) {
      this.zoneLayer = L.layerGroup().addTo(map);
    }
    this.zoneLayer.clearLayers();

    (overlays ?? []).forEach((overlay) => {
      if (!overlay) return;
      if (overlay.type === 'radio') {
        L.circle(overlay.center, {
          radius: overlay.radiusMeters,
          color: ZONE_COLOR,
          weight: 2,
          fillColor: ZONE_FILL_COLOR,
          fillOpacity: 0.18,
        }).addTo(this.zoneLayer!);
        return;
      }

      const points = overlay.points ?? [];
      if (points.length >= 3) {
        L.polygon(points, {
          color: ZONE_COLOR,
          weight: 2,
          fillColor: ZONE_FILL_COLOR,
          fillOpacity: 0.18,
        }).addTo(this.zoneLayer!);
      } else if (points.length === 2) {
        L.polyline(points, {
          color: ZONE_COLOR,
          weight: 2,
        }).addTo(this.zoneLayer!);
      }

      points.forEach((point) => {
        L.circleMarker(point, {
          radius: 5,
          color: '#ffffff',
          weight: 2,
          fillColor: ZONE_COLOR,
          fillOpacity: 1,
          bubblingMouseEvents: false,
          className: 'no-outline-marker',
        }).addTo(this.zoneLayer!);
      });

      if (interactive && overlay.draft && points.length > 0) {
        this.openUndoPopup(points[points.length - 1]);
      }
    });
  }

  private openUndoPopup(point: LatLng): void {
    if (!this.leaflet || !this.map) return;

    const popup = this.leaflet
      .popup({
        closeButton: false,
        autoClose: false,
        closeOnClick: false,
        offset: [0, -10],
        className: 'zone-undo-popup',
      })
      .setLatLng(point)
      .openOn(this.map);

    this.undoPopup = popup;

    const ref = this.createPopupComponent(ZoneUndoButtonComponent);
    ref.changeDetectorRef.detectChanges();
    ref.instance.undo.subscribe(() => this.undoPoint.emit());
    this.undoRef = ref;

    popup.setContent(ref.location.nativeElement);
    popup.update();
  }

  private closeUndoPopup(): void {
    this.undoPopup?.close();
    this.undoPopup = undefined;
    if (this.undoRef) {
      this.destroyPopupComponent(this.undoRef);
      this.undoRef = undefined;
    }
  }

  private renderMarkers(
    L: typeof Leaflet,
    map: Leaflet.Map,
    events: readonly EventMock[],
  ): void {
    this.markersMap.forEach((marker) => marker.remove());
    this.markersMap.clear();
    this.popupRefs.forEach((ref) => this.destroyPopupComponent(ref));
    this.popupRefs.clear();

    events.forEach((event) => {
      const markerColor = event.state === 'activo' ? '#ef4444' : '#22c55e';

      const marker = L.circleMarker(event.coordinates, {
        radius: 10,
        fillColor: markerColor,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9,
        className: 'no-outline-marker',
      }).addTo(map);

      this.markersMap.set(event.id, marker);

      const ref = this.createPopupComponent(MarkerPopupComponent);
      ref.setInput('event', event);
      ref.changeDetectorRef.detectChanges();
      ref.instance.details.subscribe((id) => {
        this.router.navigate(['/evento', id, 'detalles']);
      });
      this.popupRefs.set(event.id, ref);

      marker.bindPopup(ref.location.nativeElement, {
        className: 'kocha-dark-tooltip',
        closeButton: true,
        offset: [0, -10],
      });
    });
  }

  onSidebarEventSelect(event: EventMock): void {
    if (this.map) {
      this.map.setView(event.coordinates, 15);
      this.map.invalidateSize();

      const marker = this.markersMap.get(event.id);
      if (marker) {
        setTimeout(() => {
          marker.openPopup();
        }, 300);
      }
    }
  }

  private focusPendingEvent(): void {
    if (!this.pendingEventId || !this.map || !this.events()) return;
    const event = this.events()!.find((item) => item.id === this.pendingEventId);
    this.pendingEventId = null;
    if (event) this.onSidebarEventSelect(event);
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.eventSubscription.unsubscribe();
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    this.closeUndoPopup();
    this.popupRefs.forEach((ref) => this.destroyPopupComponent(ref));
    this.popupRefs.clear();
    this.zoneLayer?.clearLayers();
    this.zoneLayer = undefined;
    this.leaflet = undefined;
    this.markersMap.clear();
    this.selectionMarker?.remove();
    this.selectionMarker = undefined;
    this.selectionClickEnabled = false;
    this.map?.remove();
    this.map = undefined;
  }
}
