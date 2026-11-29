import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { ZonesPage } from './zones-page';
import { ZonesList } from '../zones-list/zones-list';
import { ZoneConfig } from '../zone-config/zone-config';
import { ZoneCard } from '../zone-card/zone-card';
import { StringsService } from '../../../core/strings/strings-service/strings-service';
import { StringsServiceStub, ZonesServiceStub } from '@testutils/stubs';
import { routes } from '../../../app.routes';
import { ZONES_MOCK } from '../zones-mock';
import { LatLng, Zone, ZoneType, ZONE_RADIUS_DEFAULT } from '../zone.model';
import { ZonesService } from '../zones-service';

vi.mock('leaflet', () => {
  const layer = () => ({ addTo: vi.fn().mockReturnThis() });
  const popupMock = {
    setLatLng: vi.fn().mockReturnThis(),
    setContent: vi.fn().mockReturnThis(),
    openOn: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    close: vi.fn(),
    getElement: vi.fn(() => document.createElement('div')),
  };
  const mapMock = {
    setView: vi.fn().mockReturnThis(),
    invalidateSize: vi.fn(),
    remove: vi.fn(),
    on: vi.fn(),
  };
  const leafletApi = {
    map: vi.fn(() => mapMock),
    tileLayer: vi.fn(() => ({ addTo: vi.fn() })),
    circleMarker: vi.fn(() => ({
      addTo: vi.fn().mockReturnThis(),
      bindPopup: vi.fn().mockReturnThis(),
      on: vi.fn().mockReturnThis(),
      openPopup: vi.fn(),
    })),
    circle: vi.fn(layer),
    polygon: vi.fn(layer),
    polyline: vi.fn(layer),
    layerGroup: vi.fn(() => ({
      addTo: vi.fn().mockReturnThis(),
      clearLayers: vi.fn(),
    })),
    popup: vi.fn(() => popupMock),
  };

  return { ...leafletApi, default: leafletApi };
});

interface ZoneRequestLike {
  userId: number;
  name: string;
  type: string;
  radiusMeters?: number;
  center?: string;
  geometry?: string;
}

function cloneZone(zone: Zone): Zone {
  return {
    ...zone,
    center: zone.center ? ([...zone.center] as LatLng) : undefined,
    geometry: zone.geometry ? zone.geometry.map((point) => [...point] as LatLng) : undefined,
  };
}

function toZoneFromRequest(request: ZoneRequestLike, id: number): Zone {
  const type: ZoneType = request.type === 'POLYGON' ? 'polygon' : 'radio';
  return {
    id,
    name: request.name,
    type,
    center: request.center ? (JSON.parse(request.center) as LatLng) : undefined,
    radiusMeters: request.radiusMeters,
    geometry: request.geometry ? (JSON.parse(request.geometry) as LatLng[]) : undefined,
    activeEventsCount: 0,
  };
}

describe('ZonesPage', () => {
  let component: ZonesPage;
  let fixture: ComponentFixture<ZonesPage>;
  let service: ZonesServiceStub;
  let apiZones: Zone[];
  let nextId: number;

  beforeEach(async () => {
    TestBed.resetTestingModule();
    apiZones = ZONES_MOCK.map(cloneZone);
    nextId = 100;
    service = new ZonesServiceStub();
    service.getZones.mockImplementation(() => of(apiZones.map(cloneZone)));
    service.createZone.mockImplementation((request: unknown) => {
      const zone = toZoneFromRequest(request as ZoneRequestLike, nextId++);
      apiZones.push(zone);
      return of(cloneZone(zone));
    });
    service.updateZone.mockImplementation((id: number, request: unknown) => {
      const zone = toZoneFromRequest(request as ZoneRequestLike, id);
      apiZones = apiZones.map((current) => (current.id === id ? zone : current));
      return of(cloneZone(zone));
    });
    service.deleteZone.mockImplementation((id: number) => {
      apiZones = apiZones.filter((zone) => zone.id !== id);
      return of({ deleted: true });
    });

    await TestBed.configureTestingModule({
      imports: [ZonesPage],
      providers: [
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: StringsService, useClass: StringsServiceStub },
        { provide: ZonesService, useValue: service },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ZonesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load zones from the API on init', () => {
    expect(service.getZones).toHaveBeenCalledTimes(1);
    expect(component.zones()).toHaveLength(ZONES_MOCK.length);
    expect(component.loading()).toBe(false);
  });

  it('should render list and map with the zone config hidden', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(fixture.debugElement.query(By.directive(ZonesList))).toBeTruthy();
    expect(fixture.debugElement.query(By.directive(ZoneConfig))).toBeNull();
    expect(el.querySelector('[data-testid="map-canvas"]')?.getAttribute('id')).toBe('zones-map');
  });

  it('should start with the API zones selected and no editing zone', () => {
    expect(component.zones()).toHaveLength(ZONES_MOCK.length);
    expect(component.selectedId()).toBe(1);
    expect(component.editingZone()).toBeNull();
    expect(component.isDrafting()).toBe(false);
    const cards = fixture.debugElement.queryAll(By.directive(ZoneCard));
    expect(cards).toHaveLength(ZONES_MOCK.length);
    expect(fixture.nativeElement.querySelector('[data-testid="zone-config-name"]')).toBeNull();
  });

  it('should show an accessible error when the API fails', async () => {
    service.getZones.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })));
    const errorFixture = TestBed.createComponent(ZonesPage);
    errorFixture.detectChanges();
    await errorFixture.whenStable();
    errorFixture.detectChanges();

    expect(errorFixture.componentInstance.errorKey()).toBe('common.error.500');
    expect(errorFixture.nativeElement.querySelector('[data-testid="zones-page-error"]')).toBeTruthy();
  });

  it('should show the zone config after starting a new zone', () => {
    component.onCreateNew();
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.directive(ZoneConfig))).toBeTruthy();
  });

  it('should show the zone config after clicking edit', () => {
    component.onEditZone(ZONES_MOCK[1]);
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.directive(ZoneConfig))).toBeTruthy();
    expect(component.editingZone()?.id).toBe(2);
  });

  it('should hide the zone config after save', () => {
    component.onEditZone(ZONES_MOCK[0]);
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(ZoneConfig))).toBeTruthy();

    component.onSave({
      name: 'Casa nueva',
      type: 'radio',
      radiusMeters: 2000,
      center: [-17.38, -66.15],
    });
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.directive(ZoneConfig))).toBeNull();
  });

  it('should expose the selected zone as a map overlay', () => {
    const overlays = component.mapOverlays();
    expect(overlays).toHaveLength(1);
    expect(overlays[0]).toMatchObject({
      id: 1,
      type: 'radio',
      center: ZONES_MOCK[0].center,
      radiusMeters: ZONES_MOCK[0].radiusMeters,
    });
  });

  it('should update selection when a zone is selected', () => {
    component.onZoneSelected(ZONES_MOCK[1]);
    expect(component.selectedId()).toBe(2);
    const overlays = component.mapOverlays();
    expect(overlays).toHaveLength(1);
    expect(overlays[0]).toMatchObject({ id: 2, type: 'polygon' });
  });

  it('should switch to create mode on createNew', () => {
    component.onCreateNew();
    expect(component.selectedId()).toBeNull();
    expect(component.editingId()).toBeNull();
    expect(component.editingZone()).toBeNull();
    expect(component.creating()).toBe(true);
    expect(component.mapOverlays()).toEqual([]);
  });

  it('should set editing zone on edit', () => {
    component.onEditZone(ZONES_MOCK[2]);
    expect(component.editingId()).toBe(3);
    expect(component.selectedId()).toBe(3);
    expect(component.draftType()).toBe('radio');
    expect(component.draftRadius()).toBe(ZONES_MOCK[2].radiusMeters);
  });

  it('should remove the zone on delete', async () => {
    component.onDeleteZone(ZONES_MOCK[0]);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(service.deleteZone).toHaveBeenCalledWith(1);
    expect(component.zones().find((zone) => zone.id === 1)).toBeUndefined();
    expect(component.selectedId()).toBe(2);
    expect(component.editingId()).toBeNull();
    expect(component.mapOverlays()).toMatchObject([{ id: 2, type: 'polygon' }]);
  });

  it('should update the zone name and leave edit mode on save', async () => {
    component.onEditZone(ZONES_MOCK[0]);
    component.onSave({
      name: 'Casa nueva',
      type: 'radio',
      radiusMeters: 2000,
      center: [-17.38, -66.15],
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(service.updateZone).toHaveBeenCalledWith(1, expect.objectContaining({
      userId: 1,
      name: 'Casa nueva',
      type: 'RADIO',
      radiusMeters: 2000,
      center: JSON.stringify([-17.38, -66.15]),
    }));
    expect(component.zones()[0].name).toBe('Casa nueva');
    expect(component.zones()[0].radiusMeters).toBe(2000);
    expect(component.zones()[0].center).toEqual([-17.38, -66.15]);
    expect(component.editingId()).toBeNull();
    expect(component.creating()).toBe(false);
    expect(component.selectedId()).toBe(1);
    expect(component.isDrafting()).toBe(false);
    expect(component.mapOverlays()[0]).toMatchObject({
      id: 1,
      type: 'radio',
      center: [-17.38, -66.15],
      radiusMeters: 2000,
    });
  });

  it('should append a zone and leave create mode on save', async () => {
    component.onCreateNew();
    component.onSave({
      name: 'Nueva zona',
      type: 'radio',
      radiusMeters: 500,
      center: [-17.4, -66.1],
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(service.createZone).toHaveBeenCalledWith(expect.objectContaining({
      userId: 1,
      name: 'Nueva zona',
      type: 'RADIO',
    }));
    expect(component.zones()).toHaveLength(ZONES_MOCK.length + 1);
    const created = component.zones()[component.zones().length - 1];
    expect(created.activeEventsCount).toBe(0);
    expect(created.center).toEqual([-17.4, -66.1]);
    expect(component.selectedId()).toBe(created.id);
    expect(component.editingId()).toBeNull();
    expect(component.creating()).toBe(false);
    expect(component.isDrafting()).toBe(false);
    expect(component.mapOverlays()[0]).toMatchObject({
      id: created.id,
      type: 'radio',
      center: [-17.4, -66.1],
    });
  });

  it('should create a radio zone by clicking the map with a 1 km default radius', () => {
    component.onCreateNew();
    component.onMapClick([-17.4, -66.1]);

    expect(component.draftCenter()).toEqual([-17.4, -66.1]);
    expect(component.draftRadius()).toBe(ZONE_RADIUS_DEFAULT);
    expect(component.mapOverlays()[0]).toMatchObject({
      type: 'radio',
      center: [-17.4, -66.1],
      radiusMeters: ZONE_RADIUS_DEFAULT,
    });
  });

  it('should add and undo polygon points while creating', () => {
    component.onCreateNew();
    component.onTypeChange('polygon');
    component.onMapClick([-17.38, -66.15]);
    component.onMapClick([-17.39, -66.16]);
    component.onMapClick([-17.4, -66.17]);

    expect(component.draftPoints()).toHaveLength(3);
    expect(component.mapOverlays()[0]).toMatchObject({ type: 'polygon' });

    component.onUndoPoint();
    expect(component.draftPoints()).toHaveLength(2);
    expect(component.draftPoints()[1]).toEqual([-17.39, -66.16]);

    component.onClearPoints();
    expect(component.draftPoints()).toHaveLength(0);
  });

  it('should persist polygon geometry on save', async () => {
    component.onCreateNew();
    component.onTypeChange('polygon');
    const points: [number, number][] = [
      [-17.38, -66.15],
      [-17.39, -66.16],
      [-17.4, -66.17],
    ];
    component.onSave({ name: 'Polígono', type: 'polygon', points });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(service.createZone).toHaveBeenCalledWith(expect.objectContaining({
      type: 'POLYGON',
      geometry: JSON.stringify(points),
    }));
    const created = component.zones()[component.zones().length - 1];
    expect(created.type).toBe('polygon');
    expect(created.geometry).toEqual(points);
    expect(component.editingId()).toBeNull();
    expect(component.creating()).toBe(false);
    expect(component.mapOverlays()[0]).toMatchObject({
      id: created.id,
      type: 'polygon',
      points,
    });
  });

  it('should not draw any zone when nothing is selected, edited or created', () => {
    component.selectedId.set(null);
    component.editingId.set(null);
    component.creating.set(false);

    expect(component.mapOverlays()).toEqual([]);
  });

  it('should leave create mode and hide the config on cancel', () => {
    component.onCreateNew();
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(ZoneConfig))).toBeTruthy();

    component.onCancel();
    fixture.detectChanges();

    expect(component.creating()).toBe(false);
    expect(component.editingId()).toBeNull();
    expect(fixture.debugElement.query(By.directive(ZoneConfig))).toBeNull();
  });

  it('should leave edit mode and hide the config on cancel', () => {
    component.onEditZone(ZONES_MOCK[0]);
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.directive(ZoneConfig))).toBeTruthy();

    component.onCancel();
    fixture.detectChanges();

    expect(component.editingId()).toBeNull();
    expect(component.isDrafting()).toBe(false);
    expect(fixture.debugElement.query(By.directive(ZoneConfig))).toBeNull();
  });

  it('should expose the zonas-interes route', () => {
    const route = routes.find((item) => item.path === 'zonas-interes');
    expect(route).toBeTruthy();
  });
});
