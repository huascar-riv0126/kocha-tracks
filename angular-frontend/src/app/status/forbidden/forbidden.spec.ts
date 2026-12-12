import { TestBed } from '@angular/core/testing';
import { provideRouter, RedirectCommand, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TranslocoService } from '@jsverse/transloco';
import { getTranslocoTestingModule } from '@testutils/stubs';
import { routes } from '../../app.routes';
import { Forbidden } from './forbidden';
import en from '../../../../public/i18n/en.json';
import es from '../../../../public/i18n/es.json';

const forbiddenTexts = (lang: Record<string, string>): string[] =>
  Object.keys(lang)
    .filter((key) => key.startsWith('forbidden.'))
    .map((key) => lang[key]);

describe('UH-65 - Forbidden', () => {
  const originalNavigation = Object.getOwnPropertyDescriptor(window, 'navigation');
  const back = vi.fn();

  function stubNavigation(value: { canGoBack: boolean; back: () => void } | undefined): void {
    Object.defineProperty(window, 'navigation', { configurable: true, value });
  }

  beforeEach(async () => {
    back.mockClear();
    stubNavigation({ canGoBack: true, back });

    await TestBed.configureTestingModule({
      imports: [Forbidden, getTranslocoTestingModule({ es, en })],
      providers: [
        provideRouter([
          ...routes.filter((route) => route.path === 'acceso-denegado'),
          {
            path: 'solo-admin',
            canActivate: [() => new RedirectCommand(TestBed.inject(Router).parseUrl('/acceso-denegado'))],
            children: [],
          },
        ]),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    if (originalNavigation) {
      Object.defineProperty(window, 'navigation', originalNavigation);
    } else {
      Reflect.deleteProperty(window, 'navigation');
    }
  });

  function createComponent() {
    const fixture = TestBed.createComponent(Forbidden);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    return {
      root,
      home: root.querySelector<HTMLAnchorElement>('[data-testid="forbidden-home"]')!,
      back: root.querySelector<HTMLButtonElement>('[data-testid="forbidden-back"]')!,
    };
  }

  it('should show every prototype text in Spanish', () => {
    const { root } = createComponent();

    for (const text of forbiddenTexts(es)) {
      expect(root.textContent).toContain(text);
    }
    expect(root.querySelector('h1')?.textContent?.trim()).toBe(es['forbidden.title']);
    expect(root.querySelector('[data-testid="forbidden-icon"] svg')).toBeTruthy();
  });

  it('should show every text in English when that language is active', () => {
    TestBed.inject(TranslocoService).setActiveLang('en');
    const { root } = createComponent();

    expect(forbiddenTexts(en)).toHaveLength(forbiddenTexts(es).length);
    for (const text of forbiddenTexts(en)) {
      expect(root.textContent).toContain(text);
    }
  });

  it('should label the card with its title and description', () => {
    const { root } = createComponent();
    const card = root.querySelector('section')!;

    expect(root.querySelector(`#${card.getAttribute('aria-labelledby')}`)?.tagName).toBe('H1');
    expect(root.querySelector(`#${card.getAttribute('aria-describedby')}`)).toBeTruthy();
  });

  it('should link to the home page', () => {
    expect(createComponent().home.getAttribute('href')).toBe('/');
  });

  it('should go back when there is a previous page', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');

    createComponent().back.click();

    expect(back).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  });

  it.each([
    ['there is no previous page', { canGoBack: false, back }],
    ['the browser does not support the Navigation API', undefined],
  ])('should go home when %s', (_case, navigation) => {
    stubNavigation(navigation);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    createComponent().back.click();

    expect(navigate).toHaveBeenCalledWith('/');
    expect(back).not.toHaveBeenCalled();
  });

  it('should be shown when a guard denies access to a route', async () => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/solo-admin', Forbidden);

    expect(TestBed.inject(Router).url).toBe('/acceso-denegado');
    expect(harness.routeNativeElement?.textContent).toContain(es['forbidden.title']);
  });
});
