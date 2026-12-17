import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { getTranslocoTestingModule } from '@testutils/stubs';
import { currentUser } from './user/user-service';

describe('App', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    currentUser.set(null);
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

  it('restores the stored user after the root view renders', async () => {
    const user = { id: 7, username: 'route-user', role: 'USER' };
    window.localStorage.setItem('kocha-tracks.current-user', JSON.stringify(user));

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(currentUser()).toEqual(user);
  });
});
