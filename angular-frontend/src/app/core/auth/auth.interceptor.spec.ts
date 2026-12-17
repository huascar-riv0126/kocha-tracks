import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { installMemoryStorage } from '../../testing/memory-storage';
import { currentUser } from '../../user/user-service';
import { authInterceptor } from './auth.interceptor';
import {
  AUTH_STORAGE_KEY,
  AuthTokenService,
} from './auth-token.service';
import type { AuthUser } from './auth.model';

function createToken(expSeconds: number = Math.floor(Date.now() / 1000) + 3600): string {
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

describe('UH-61 authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let tokenService: AuthTokenService;

  beforeEach(() => {
    installMemoryStorage();
    localStorage.clear();
    currentUser.set(null);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        AuthTokenService,
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    tokenService = TestBed.inject(AuthTokenService);
  });

  afterEach(() => {
    httpMock.verify();
    currentUser.set(null);
  });

  it('adds the Bearer token when a session exists', () => {
    const token = createToken();
    tokenService.save(token, user);

    firstValueFrom(http.get('/api/v1/events')).catch(() => undefined);

    const req = httpMock.expectOne('/api/v1/events');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    req.flush([]);
  });

  it('does not add an Authorization header without a session', () => {
    firstValueFrom(http.get('/api/v1/events')).catch(() => undefined);

    const req = httpMock.expectOne('/api/v1/events');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it('discards an expired token before sending the request', () => {
    const expiredToken = createToken(Math.floor(Date.now() / 1000) - 60);
    tokenService.save(expiredToken, user);
    currentUser.set(user);

    firstValueFrom(http.get('/api/v1/events')).catch(() => undefined);

    const req = httpMock.expectOne('/api/v1/events');
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(tokenService.token()).toBeNull();
    expect(currentUser()).toBeNull();
    req.flush([]);
  });

  it('clears the session when the API responds with 401', async () => {
    const token = createToken();
    tokenService.save(token, user);
    currentUser.set(user);

    const result = firstValueFrom(http.get('/api/v1/users'));

    httpMock.expectOne('/api/v1/users').flush(
      { status: 401, message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' },
    );

    await expect(result).rejects.toMatchObject({ status: 401 });
    expect(tokenService.token()).toBeNull();
    expect(currentUser()).toBeNull();
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });
});
