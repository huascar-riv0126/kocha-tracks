import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { By } from '@angular/platform-browser';
import { setRequiredInputs } from '@testutils/set-required-inputs';
import { StringsService } from '../../../core/strings/strings-service/strings-service';
import { StringsServiceStub } from '@testutils/stubs';
import { ZonesList } from './zones-list';
import { ZoneCard } from '../zone-card/zone-card';
import { ZONES_MOCK } from '../zones-mock';

describe('ZonesList', () => {
  let component: ZonesList;
  let fixture: ComponentFixture<ZonesList>;

  interface SetupInputs {
    zones?: typeof ZONES_MOCK;
    selectedId?: number | null;
    editingId?: number | null;
    loading?: boolean;
    filtered?: boolean;
  }

  async function setup(inputs: SetupInputs = {}) {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ZonesList],
      providers: [{ provide: StringsService, useClass: StringsServiceStub }],
    }).compileComponents();

    fixture = TestBed.createComponent(ZonesList);
    component = fixture.componentInstance;
    setRequiredInputs(fixture, {
      zones: inputs.zones ?? ZONES_MOCK,
      selectedId: inputs.selectedId ?? null,
      editingId: inputs.editingId ?? null,
    });
    fixture.componentRef.setInput('loading', inputs.loading ?? false);
    fixture.componentRef.setInput('filtered', inputs.filtered ?? false);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    await setup();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the header and new zone button', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="zones-list"]')).toBeTruthy();
    expect(el.querySelector('[data-testid="zones-list-new"]')).toBeTruthy();
    expect(el.textContent).toContain('zones.my.title');
    expect(el.textContent).toContain('zones.new');
  });

  it('should render one card per zone', () => {
    const cards = fixture.debugElement.queryAll(By.directive(ZoneCard));
    expect(cards).toHaveLength(ZONES_MOCK.length);
  });

  it('should mark the selected zone', async () => {
    await setup({ selectedId: 1 });
    const cards = fixture.debugElement.queryAll(By.directive(ZoneCard));
    expect(cards[0].componentInstance.selected()).toBe(true);
    expect(cards[1].componentInstance.selected()).toBe(false);
  });

  it('should mark the editing zone', async () => {
    await setup({ selectedId: 1, editingId: 1 });
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="zone-card-editing"]')).toBeTruthy();
  });

  it('should emit zoneSelected when a card is selected', () => {
    const emitSpy = vi.spyOn(component.zoneSelected, 'emit');
    component.onSelect(ZONES_MOCK[0]);
    expect(emitSpy).toHaveBeenCalledWith(ZONES_MOCK[0]);
  });

  it('should emit createNew when the button is clicked', () => {
    const emitSpy = vi.spyOn(component.createNew, 'emit');
    const button: HTMLButtonElement | null = fixture.nativeElement.querySelector(
      '[data-testid="zones-list-new"]',
    );
    button?.click();
    expect(emitSpy).toHaveBeenCalled();
  });

  it('should re-emit editZone and deleteZone from cards', () => {
    const editSpy = vi.spyOn(component.editZone, 'emit');
    const deleteSpy = vi.spyOn(component.deleteZone, 'emit');
    const cards = fixture.debugElement.queryAll(By.directive(ZoneCard));
    cards[0].triggerEventHandler('editZone', ZONES_MOCK[0]);
    cards[0].triggerEventHandler('deleteZone', ZONES_MOCK[0]);
    expect(editSpy).toHaveBeenCalledWith(ZONES_MOCK[0]);
    expect(deleteSpy).toHaveBeenCalledWith(ZONES_MOCK[0]);
  });

  it('should show skeletons and hide the empty message while loading', async () => {
    await setup({ loading: true });

    expect(fixture.nativeElement.querySelector('[data-testid="zones-list-skeleton"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[data-testid="zones-list-empty"]')).toBeNull();
    expect(fixture.debugElement.queryAll(By.directive(ZoneCard))).toHaveLength(0);
  });

  it('should show the empty state when there are no zones', async () => {
    await setup({ zones: [] });

    expect(
      fixture.nativeElement.querySelector('[data-testid="zones-list-empty"]')?.textContent?.trim(),
    ).toBe('zones.empty');
    expect(fixture.nativeElement.querySelector('app-zone-card')).toBeNull();
  });

  it('should show the filtered empty message when a filter hides every zone', async () => {
    await setup({ zones: [], filtered: true });

    expect(
      fixture.nativeElement.querySelector('[data-testid="zones-list-empty"]')?.textContent?.trim(),
    ).toBe('zones.filtered.empty');
    expect(fixture.nativeElement.textContent).not.toContain('zones.empty');
  });
});
