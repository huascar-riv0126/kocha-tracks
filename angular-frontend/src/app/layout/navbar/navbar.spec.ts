import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Navbar } from './navbar';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { currentUser } from '../../user/user-service';
import { AuthSessionService } from '../../core/auth/auth-session.service';

describe('Navbar', () => {
  let component: Navbar;
  let fixture: ComponentFixture<Navbar>;
  let authSessionMock: { logout: ReturnType<typeof vi.fn>; user: typeof currentUser };

  beforeEach(async () => {
    currentUser.set(null);
    authSessionMock = { logout: vi.fn(), user: currentUser };
    await TestBed.configureTestingModule({
      imports: [
        Navbar,
        TranslocoTestingModule.forRoot({
          langs: {
            es: {
              'navbar.home': 'Inicio',
              'navbar.map': 'Mapa',
              'navbar.history': 'Historial',
              'navbar.forum': 'Comunidad',
              'navbar.sources': 'Fuentes',
              'navbar.sign.out': 'Registrarse',
              'navbar.sign.in': 'Iniciar Sesión',
              'navbar.logout': 'Cerrar sesión',
              'navbar.greeting': 'Hola, {{name}}',
              'navbar.notifications': 'Notificaciones',
              'navbar.profile': 'Perfil',
              'navbar.avatarAlt': 'Avatar de usuario',
            },
            en: {},
          },
          translocoConfig: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
          },
          preloadLangs: true,
        }),
      ],
      providers: [
        provideRouter([]),
        { provide: AuthSessionService, useValue: authSessionMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Navbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
    afterEach(() => {
      currentUser.set(null);
    });
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should link Mapa to the /map route', () => {
    fixture.detectChanges();
    const links: HTMLAnchorElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('.navbar-links a'),
    );
    const mapLink = links.find(link => link.getAttribute('href') === '/map');
    expect(mapLink).toBeTruthy();
  });

  it('should link Inicio to the landing root route', () => {
    fixture.detectChanges();
    const links: HTMLAnchorElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('.navbar-links a'),
    );
    const homeLink = links.find(link => link.getAttribute('href') === '/');
    expect(homeLink).toBeTruthy();
  });

  it('shows sign in and sign up links when no user is logged in (visitante)', () => {
    currentUser.set(null);
    fixture.detectChanges();

    const authContainer: HTMLElement = fixture.nativeElement.querySelector('.navbar-auth');
    expect(authContainer.textContent).toContain('Registrarse');
    expect(authContainer.textContent).toContain('Iniciar Sesión');
    expect(authContainer.textContent).not.toContain('Cerrar sesión');
    expect(authContainer.querySelector('a[routerlink="/notificaciones"], a[href="/notificaciones"]')).toBeFalsy();
    expect(authContainer.querySelector('a[routerlink="/perfil"], a[href="/perfil"]')).toBeFalsy();
  });

  it('shows avatar image when authenticated user has avatarUrl (foto de perfil)', () => {
    currentUser.set({ id: 1, username: 'EduardoQA', role: 'USER', avatarUrl: 'https://example.com/avatar.png' });
    fixture.detectChanges();

    const authContainer: HTMLElement = fixture.nativeElement.querySelector('.navbar-auth');
    const img = authContainer.querySelector('img[alt="Avatar de usuario"]') as HTMLImageElement | null;
    expect(img).toBeTruthy();
    expect(img?.getAttribute('src')).toBe('https://example.com/avatar.png');
    expect(authContainer.textContent).toContain('Cerrar sesión');
  });

  it('shows 2 initials when authenticated user has no avatar and full name (nombre y apellido)', () => {
    currentUser.set({ id: 2, username: 'Juan Pérez', role: 'USER' });
    fixture.detectChanges();

    const authContainer: HTMLElement = fixture.nativeElement.querySelector('.navbar-auth');
    const initialsEl = authContainer.querySelector('[aria-label="Avatar de usuario"]');
    expect(initialsEl?.textContent?.trim()).toBe('JP');
    const img = authContainer.querySelector('img[alt="Avatar de usuario"]');
    expect(img).toBeFalsy();
  });

  it('shows 1 initial when authenticated user has no avatar and only one name/username', () => {
    currentUser.set({ id: 3, username: 'Juan', role: 'USER' });
    fixture.detectChanges();

    const authContainer: HTMLElement = fixture.nativeElement.querySelector('.navbar-auth');
    const initialsEl = authContainer.querySelector('[aria-label="Avatar de usuario"]');
    expect(initialsEl?.textContent?.trim()).toBe('J');
  });

  it('calls authSession.logout when clicking the logout button', () => {
    currentUser.set({ id: 1, username: 'EduardoQA', role: 'USER' });
    fixture.detectChanges();

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('.navbar-auth button'),
    ) as HTMLButtonElement[];
    const logoutButton = buttons[buttons.length - 1];
    expect(logoutButton).toBeTruthy();

    logoutButton.click();
    fixture.detectChanges();

    expect(authSessionMock.logout).toHaveBeenCalledTimes(1);
  });
});