import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import {
  installMemoryStorage,
} from '../../testing/memory-storage';
import {
  currentUser,
  LOGIN_API_URL,
} from '../../user/user-service';
import { AuthSessionService } from './auth-session.service';
import {
  AUTH_STORAGE_KEY,
  AuthTokenService,
} from './auth-token.service';
import type { AuthUser } from './auth.model';

function createToken(expSeconds: number): string {
  const encode = (value: unknown): string =>
    btoa(JSON.stringify(value))
      .replace(/=+$/, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

  return [
    encode({ alg: 'HS256', typ: 'JWT' }),
    encode({
      sub: '1',
      username: 'EduardoQA',
      roles: ['USER'],
      exp: expSeconds,
    }),
    'signature',
  ].join('.');
}

const user: AuthUser = { id: 1, username: 'EduardoQA', role: 'USER' };

describe('UH-61 AuthSessionService', () => {
  let service: AuthSessionService;
  let tokenService: AuthTokenService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    installMemoryStorage();
    localStorage.clear();
    currentUser.set(null);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AuthSessionService,
        AuthTokenService,
      ],
    });

    service = TestBed.inject(AuthSessionService);
    tokenService = TestBed.inject(AuthTokenService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    currentUser.set(null);
  });

  it('stores the JWT and user after a successful login', async () => {
    const token = createToken(Math.floor(Date.now() / 1000) + 3600);
    const result = firstValueFrom(
      service.login({ email: 'eduardo@example.com', password: 'secret' })
    );

    const req = httpMock.expectOne(LOGIN_API_URL);
    expect(req.request.method).toBe('POST');
    req.flush({
      token,
      tokenType: 'Bearer',
      expiresIn: 3600,
      user,
    });

    await expect(result).resolves.toMatchObject({ token });
    expect(service.token()).toBe(token);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.user()).toEqual(user);
    expect(currentUser()).toEqual(user);

    const stored = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) ?? 'null');
    expect(stored).toEqual({ token, user });
  });

  it('restores a persisted, non-expired session', () => {
    const token = createToken(Math.floor(Date.now() / 1000) + 3600);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token, user }));

    expect(tokenService.restoreSession()).toEqual(user);
    expect(tokenService.token()).toBe(token);
    expect(tokenService.isAuthenticated()).toBe(true);
  });

  it('discards an expired persisted session', () => {
    const token = createToken(Math.floor(Date.now() / 1000) - 60);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token, user }));

    expect(tokenService.restoreSession()).toBeNull();
    expect(tokenService.token()).toBeNull();
    expect(tokenService.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it('discards a malformed persisted session', () => {
    localStorage.setItem(AUTH_STORAGE_KEY, '{not-json');

    expect(tokenService.restoreSession()).toBeNull();
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it('clears token, user and storage on logout', () => {
    const token = createToken(Math.floor(Date.now() / 1000) + 3600);
    tokenService.save(token, user);
    currentUser.set(user);

    service.logout();

    expect(service.token()).toBeNull();
    expect(service.user()).toBeNull();
    expect(tokenService.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });
});
