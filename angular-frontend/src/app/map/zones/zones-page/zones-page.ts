import { Component, computed, effect, inject, OnDestroy, signal } from '@angular/core';
import { pendingUntilEvent, toObservable } from '@angular/core/rxjs-interop';
import { catchError, finalize, of, Subscription, switchMap, tap } from 'rxjs';
import { MapView } from '../../map-view/map-view';
import { ZonesList } from '../zones-list/zones-list';
import { ZoneConfig } from '../zone-config/zone-config';
import { GetStringsPipe } from '../../../core/strings/get-strings-pipe';
import { apiErrorKey, ApiError, asApiError } from '../../../core/api/api-error.model';
import { toZoneRequest } from '../../../core/api/mappers/zone.mapper';
import { currentUser } from '../../../user/user-service';
import {
  LatLng,
  Zone,
  ZoneDraft,
  ZoneMapOverlay,
  ZoneType,
  ZONE_RADIUS_DEFAULT,
} from '../zone.model';
import { ZonesService } from '../zones-service';

/** Fallback while there is no authenticated session; the backend requires a creator id. */
const DEFAULT_ZONE_USER_ID = 1;

@Component({
  selector: 'app-zones-page',
  standalone: true,
  imports: [MapView, ZonesList, ZoneConfig, GetStringsPipe],
  templateUrl: './zones-page.html',
  styleUrl: './zones-page.css',
})
export class ZonesPage implements OnDestroy {
  private readonly zonesService = inject(ZonesService);
  private readonly subscriptions = new Subscription();
  private readonly refresh = signal(0);
  private readonly requestError = signal<ApiError | null>(null);

  readonly zones = signal<Zone[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);

  readonly selectedId = signal<number | null>(null);
  readonly editingId = signal<number | null>(null);
  readonly creating = signal(false);

  readonly draftType = signal<ZoneType>('radio');
  readonly draftCenter = signal<LatLng | null>(null);
  readonly draftPoints = signal<LatLng[]>([]);
  readonly draftRadius = signal<number>(ZONE_RADIUS_DEFAULT);

  constructor() {
    // Una sola petición GET por refresh: un único suscriptor con `switchMap`.
    this.subscriptions.add(
      toObservable(this.refresh)
        .pipe(
          switchMap(() =>
            this.zonesService.getZones().pipe(
              tap(() => this.requestError.set(null)),
              catchError((error: unknown) => {
                this.requestError.set(asApiError(error));
                return of<Zone[]>([]);
              }),
              finalize(() => this.loading.set(false)),
            ),
          ),
          pendingUntilEvent(),
        )
        .subscribe((zones) => this.zones.set(zones)),
    );

    // Conserva una selección válida tras recargar; solo la limpia si su zona desapareció.
    effect(() => {
      const zones = this.zones();
      const selectedId = this.selectedId();
      if (!zones.some((zone) => zone.id === selectedId)) {
        this.selectedId.set(zones[0]?.id ?? null);
      }
    });
  }

  readonly errorKey = computed(() => {
    const error = this.requestError();
    return error ? apiErrorKey(error) : null;
  });

  readonly editingZone = computed(
    () => this.zones().find((zone) => zone.id === this.editingId()) ?? null,
  );

  readonly selectedZone = computed(
    () => this.zones().find((zone) => zone.id === this.selectedId()) ?? null,
  );

  readonly isDrafting = computed(() => this.creating() || this.editingId() !== null);

  readonly mapOverlays = computed<ZoneMapOverlay[]>(() => {
    if (this.creating()) {
      const draft = this.buildDraftOverlay('draft', true);
      return draft ? [draft] : [];
    }

    const overlays: ZoneMapOverlay[] = [];
    const editing = this.editingZone();

    if (editing) {
      const draft = this.buildDraftOverlay(editing.id, true);
      if (draft) overlays.push(draft);
    }

    const selected = this.selectedZone();
    if (selected && selected.id !== editing?.id) {
      const overlay = this.buildZoneOverlay(selected);
      if (overlay) overlays.push(overlay);
    }

    return overlays;
  });

  onZoneSelected(zone: Zone): void {
    this.selectedId.set(zone.id);
  }

  onCreateNew(): void {
    this.creating.set(true);
    this.selectedId.set(null);
    this.editingId.set(null);
    this.resetDraft();
  }

  onEditZone(zone: Zone): void {
    this.creating.set(false);
    this.selectedId.set(zone.id);
    this.editingId.set(zone.id);
    this.syncDraftFromZone(zone);
  }

  onDeleteZone(zone: Zone): void {
    this.saving.set(true);
    this.requestError.set(null);
    this.subscriptions.add(
      this.zonesService.deleteZone(zone.id).subscribe({
        next: () => {
          this.saving.set(false);
          if (this.selectedId() === zone.id) this.selectedId.set(null);
          if (this.editingId() === zone.id) {
            this.editingId.set(null);
            this.creating.set(false);
            this.resetDraft();
          }
          this.reload();
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.requestError.set(asApiError(error));
        },
      }),
    );
  }

  onMapClick(point: LatLng): void {
    if (!this.isDrafting()) return;

    if (this.draftType() === 'radio') {
      this.draftCenter.set(point);
      return;
    }

    this.draftPoints.update((points) => [...points, point]);
  }

  onUndoPoint(): void {
    this.draftPoints.update((points) => points.slice(0, -1));
  }

  onClearPoints(): void {
    this.draftPoints.set([]);
  }

  onRadiusChange(radius: number): void {
    this.draftRadius.set(radius);
  }

  onTypeChange(type: ZoneType): void {
    this.draftType.set(type);
  }

  onSave(draft: ZoneDraft): void {
    const editingId = this.editingId();
    const request = toZoneRequest(draft, this.userId());
    const operation =
      editingId !== null
        ? this.zonesService.updateZone(editingId, request)
        : this.zonesService.createZone(request);

    this.saving.set(true);
    this.requestError.set(null);
    this.subscriptions.add(
      operation.subscribe({
        next: (savedZone) => {
          this.saving.set(false);
          this.selectedId.set(savedZone.id);
          this.editingId.set(null);
          this.creating.set(false);
          this.resetDraft();
          // Una sola recarga controlada para reflejar el estado del servidor.
          this.reload();
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.requestError.set(asApiError(error));
        },
      }),
    );
  }

  onCancel(): void {
    this.creating.set(false);
    this.editingId.set(null);
    this.resetDraft();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  private reload(): void {
    this.loading.set(true);
    this.refresh.update((value) => value + 1);
  }

  private userId(): number {
    return currentUser()?.id ?? DEFAULT_ZONE_USER_ID;
  }

  private syncDraftFromZone(zone: Zone): void {
    this.draftType.set(zone.type);
    this.draftCenter.set(zone.center ?? null);
    this.draftPoints.set(zone.geometry ? [...zone.geometry] : []);
    this.draftRadius.set(zone.radiusMeters ?? ZONE_RADIUS_DEFAULT);
  }

  private resetDraft(): void {
    this.draftType.set('radio');
    this.draftCenter.set(null);
    this.draftPoints.set([]);
    this.draftRadius.set(ZONE_RADIUS_DEFAULT);
  }

  private buildDraftOverlay(id: number | 'draft', draft: boolean): ZoneMapOverlay | null {
    if (this.draftType() === 'radio') {
      const center = this.draftCenter();
      if (!center) return null;
      return {
        id,
        type: 'radio',
        center,
        radiusMeters: this.draftRadius(),
        draft,
      };
    }

    return {
      id,
      type: 'polygon',
      points: [...this.draftPoints()],
      draft,
    };
  }

  private buildZoneOverlay(zone: Zone): ZoneMapOverlay | null {
    if (zone.type === 'radio') {
      if (!zone.center) return null;
      return {
        id: zone.id,
        type: 'radio',
        center: zone.center,
        radiusMeters: zone.radiusMeters ?? ZONE_RADIUS_DEFAULT,
      };
    }

    return {
      id: zone.id,
      type: 'polygon',
      points: zone.geometry ? [...zone.geometry] : [],
    };
  }
}
