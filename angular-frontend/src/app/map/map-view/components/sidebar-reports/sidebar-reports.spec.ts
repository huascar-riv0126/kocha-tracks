import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { SidebarReportsComponent } from './sidebar-reports';
import { StringsService } from '../../../../core/strings/strings-service/strings-service';
import { STRINGS_LOADER } from '../../../../core/strings/strings-token';
import { EventMock } from '../../../../event/event-mock.model';

describe('SidebarReportsComponent', () => {
  let component: SidebarReportsComponent;
  let fixture: ComponentFixture<SidebarReportsComponent>;

  const mockEvents = [
    {
      id: 1,
      title: 'Bloqueo Activo',
      state: 'activo',
      elapsedTime: '10 min',
      coordinates: [-17.38, -66.15] as [number, number],
    },
    {
      id: 2,
      title: 'Bloqueo Resuelto',
      state: 'resuelto',
      elapsedTime: '1 hora',
      coordinates: [-17.39, -66.16] as [number, number],
    },
  ] as EventMock[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SidebarReportsComponent],
      providers: [
        StringsService,
        {
          provide: STRINGS_LOADER,
          useValue: { load: () => Promise.resolve({}) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SidebarReportsComponent);
    fixture.componentRef.setInput('events', mockEvents);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should filter active events by default', () => {
    expect(component.filteredEvents().length).toBe(1);
    expect(component.filteredEvents()[0].state).toBe('activo');
  });

  it('should switch to historical tab and filter resolved events', () => {
    component.selectTab('historicos');
    expect(component.filteredEvents().length).toBe(1);
    expect(component.filteredEvents()[0].state).toBe('resuelto');
  });

  it('should show skeletons and hide the empty message while loading', () => {
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="sidebar-reports-skeleton"]'),
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector('[data-testid="sidebar-reports-empty"]'),
    ).toBeNull();
    expect(fixture.nativeElement.querySelector('app-report-card')).toBeNull();
  });

  it('should show the reports empty message when there are no reports', () => {
    fixture.componentRef.setInput('events', []);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="sidebar-reports-empty"]')?.textContent?.trim(),
    ).toBe('sidebarReports.empty');
    expect(fixture.nativeElement.textContent).not.toContain('map.empty');
    expect(fixture.nativeElement.textContent).not.toContain('sources.empty');
  });

  it('should show the friendly API error instead of the empty message', () => {
    fixture.componentRef.setInput('events', []);
    fixture.componentRef.setInput('errorKey', 'common.error.429');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="sidebar-reports-error"]')?.textContent?.trim(),
    ).toBe('common.error.429');
    expect(
      fixture.nativeElement.querySelector('[data-testid="sidebar-reports-empty"]'),
    ).toBeNull();
  });
});
