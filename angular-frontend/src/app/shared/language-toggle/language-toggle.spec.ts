import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTransloco, TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LanguageToggle } from './language-toggle';
import { getTranslocoTestingModule } from '@testutils/stubs';
import { TranslocoHttpLoader } from '../../transloco-loader';

@Component({
  imports: [LanguageToggle, TranslocoPipe],
  template: `
    <app-language-toggle />
    <nav>{{ 'navbar.home' | transloco }}</nav>
    <h1>{{ 'sources.hero.title' | transloco }}</h1>
    <p data-testid="sources-empty">{{ 'sources.empty' | transloco }}</p>
  `,
})
class LanguageSwitchHost {}

describe('LanguageToggle', () => {
  let component: LanguageToggle;
  let fixture: ComponentFixture<LanguageToggle>;
  let translocoService: TranslocoService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LanguageToggle, getTranslocoTestingModule()],
    }).compileComponents();

    translocoService = TestBed.inject(TranslocoService);
    fixture = TestBed.createComponent(LanguageToggle);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should change language dynamically when toggleLang is called', () => {
    component.toggleLang();
    expect(translocoService.getActiveLang()).toBe('en');
    expect(component.currentLang()).toBe('en');

    component.toggleLang();
    expect(translocoService.getActiveLang()).toBe('es');
    expect(component.currentLang()).toBe('es');
  });
});

describe('Language switching with a dictionary loaded over HTTP', () => {
  let fixture: ComponentFixture<LanguageSwitchHost>;
  let http: HttpTestingController;

  const es = {
    'navbar.home': 'Inicio',
    'sources.hero.title': 'Fuentes de Datos sobre los eventos',
    'sources.empty': 'No hay fuentes de datos disponibles en este momento.',
  };
  const en = {
    'navbar.home': 'Home',
    'sources.hero.title': 'Event Data Sources',
    'sources.empty': 'No data sources are available right now.',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LanguageSwitchHost],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTransloco({
          config: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
            fallbackLang: 'es',
            reRenderOnLangChange: true,
            prodMode: true,
          },
          loader: TranslocoHttpLoader,
        }),
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LanguageSwitchHost);
    fixture.detectChanges();
    http.expectOne('/i18n/es.json').flush(es);
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
  });

  it('renders the i18n dictionary on the first load', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('nav')?.textContent).toBe('Inicio');
    expect(el.querySelector('h1')?.textContent).toBe('Fuentes de Datos sobre los eventos');
    expect(el.querySelector('[data-testid="sources-empty"]')?.textContent).toBe(
      'No hay fuentes de datos disponibles en este momento.',
    );
  });

  it('updates the translation pipes after the switch to English finishes loading', async () => {
    const el: HTMLElement = fixture.nativeElement;

    el.querySelector('button')!.click();
    fixture.detectChanges();
    http.expectOne('/i18n/en.json').flush(en);
    await fixture.whenStable();

    expect(el.querySelector('nav')?.textContent).toBe('Home');
    expect(el.querySelector('h1')?.textContent).toBe('Event Data Sources');
    expect(el.querySelector('[data-testid="sources-empty"]')?.textContent).toBe(
      'No data sources are available right now.',
    );
  });

  it('keeps the pipes in sync on subsequent switches using cached dictionaries', async () => {
    const el: HTMLElement = fixture.nativeElement;
    const toggle = el.querySelector('button')!;

    toggle.click();
    fixture.detectChanges();
    http.expectOne('/i18n/en.json').flush(en);
    await fixture.whenStable();

    toggle.click();
    await fixture.whenStable();
    http.expectNone('/i18n/es.json');
    expect(el.querySelector('nav')?.textContent).toBe('Inicio');
    expect(el.querySelector('h1')?.textContent).toBe('Fuentes de Datos sobre los eventos');

    toggle.click();
    await fixture.whenStable();
    http.expectNone('/i18n/en.json');
    expect(el.querySelector('nav')?.textContent).toBe('Home');
    expect(el.querySelector('h1')?.textContent).toBe('Event Data Sources');
  });

  it('keeps Spanish selected when an earlier English request finishes later', async () => {
    const el: HTMLElement = fixture.nativeElement;
    const toggle = el.querySelector('button')!;

    toggle.click();
    fixture.detectChanges();
    const englishRequest = http.expectOne('/i18n/en.json');

    toggle.click();
    fixture.detectChanges();
    englishRequest.flush(en);
    await fixture.whenStable();

    expect(toggle.textContent?.trim()).toBe('ES');
    expect(el.querySelector('nav')?.textContent).toBe('Inicio');
    expect(el.querySelector('h1')?.textContent).toBe('Fuentes de Datos sobre los eventos');
  });
});
