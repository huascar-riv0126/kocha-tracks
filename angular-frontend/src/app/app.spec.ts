import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { getTranslocoTestingModule } from '@testutils/stubs';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App, getTranslocoTestingModule()],
      providers: [provideRouter([{ path: '**', children: [] }])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the navbar and footer', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-navbar')).toBeTruthy();
    expect(compiled.querySelector('app-footer')).toBeTruthy();
  });

  it.each([
    ['/acceso-denegado', false],
    ['/en-construccion', false],
    ['/otra-pagina', true],
  ])('should set the navbar and footer visibility on %s', async (url, visible) => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl(url);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(!!compiled.querySelector('app-navbar')).toBe(visible);
    expect(!!compiled.querySelector('app-footer')).toBe(visible);
  });
});
