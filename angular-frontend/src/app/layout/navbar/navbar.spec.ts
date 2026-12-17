import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Navbar } from './navbar';
import { getTranslocoTestingModule } from '@testutils/stubs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { currentUser } from '../../user/user-service';
import { AuthSessionService } from '../../core/auth/auth-session.service';
import { NotificationService } from '../../notifications/notification-service';
import { of } from 'rxjs';


describe('Navbar', () => {
  let component: Navbar;
  let fixture: ComponentFixture<Navbar>;
  let authSessionMock: { logout: ReturnType<typeof vi.fn> };
  let notificationServiceMock: { getByUserId: ReturnType<typeof vi.fn> };

  afterEach(() => {
    currentUser.set(null);
  });

  beforeEach(async () => {
    currentUser.set(null);
    authSessionMock = { logout: vi.fn() };
    notificationServiceMock = { getByUserId: vi.fn().mockReturnValue(of([])) };
    await TestBed.configureTestingModule({
      imports: [Navbar, getTranslocoTestingModule()],
      providers: [
        provideRouter([]),
        { provide: AuthSessionService, useValue: authSessionMock },
        { provide: NotificationService, useValue: notificationServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Navbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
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

  it('shows sign in and sign up links when no user is logged in', () => {
    currentUser.set(null);
    fixture.detectChanges();

    const authContainer: HTMLElement = fixture.nativeElement.querySelector('.navbar-auth');
    expect(authContainer.textContent).toContain('navbar.sign.out');
    expect(authContainer.textContent).toContain('navbar.sign.in');
    expect(authContainer.textContent).not.toContain('navbar.logout');
  });

  it('shows user greeting and logout button when a user is logged in', () => {
    currentUser.set({ id: 1, username: 'EduardoQA', role: 'USER' });
    fixture.detectChanges();

    const authContainer: HTMLElement = fixture.nativeElement.querySelector('.navbar-auth');
    expect(authContainer.textContent).toContain('navbar.greeting');
    expect(fixture.nativeElement.querySelector('[data-testid="navbar-logout"]')?.getAttribute('aria-label')).toBe('navbar.logout');
    expect(authContainer.textContent).not.toContain('navbar.sign.in');
    expect(fixture.nativeElement.querySelector('[data-testid="navbar-notifications"]')).toBeTruthy();
  });

  it('shows the unread notification count on the bell', async () => {
    notificationServiceMock.getByUserId.mockReturnValue(
      of([
        { id: '1', read: false },
        { id: '2', read: false },
        { id: '3', read: true },
      ]),
    );
    currentUser.set({ id: 8, username: 'EduardoQA', role: 'USER' });
    component.ngDoCheck();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(notificationServiceMock.getByUserId).toHaveBeenCalledWith(8);
    expect(fixture.nativeElement.querySelector('[data-testid="navbar-unread-badge"]')?.textContent?.trim()).toBe('2');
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
