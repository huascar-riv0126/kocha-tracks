import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  currentUser,
  CreateUserRequest,
  LOGIN_API_URL,
  USERS_API_URL,
  UserResponse,
  UserService,
  restoreCurrentUser,
  setCurrentUser,
} from './user-service';

describe('UH-37 UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  const payload: CreateUserRequest = {
    username: 'eduardo_qa',
    email: 'eduardo@example.com',
    password: 'password123',
  };
  const mockResponse: UserResponse = {
    id: 1,
    username: 'eduardo_qa',
    role: 'USER',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), UserService],
    });

    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
    currentUser.set(null);
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created and define the base API URL constant', () => {
    const expectedUrl = `${environment.apiBaseUrl}/api/v1/users`;

    expect(service).toBeTruthy();
    expect(service.apiUrl).toBe(expectedUrl);
    expect(USERS_API_URL).toBe(expectedUrl);
    expect(service.loginUrl).toBe(`${environment.apiBaseUrl}/api/v1/auth/login`);
    expect(LOGIN_API_URL).toBe(service.loginUrl);
  });

  it('gets all users', async () => {
    const result = firstValueFrom(service.getAllUsers());

    const req = httpMock.expectOne(USERS_API_URL);
    expect(req.request.method).toBe('GET');
    req.flush([mockResponse]);

    await expect(result).resolves.toEqual([mockResponse]);
  });

  it('gets one user by id', async () => {
    const result = firstValueFrom(service.getUserById(7));

    const req = httpMock.expectOne(`${USERS_API_URL}/7`);
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);

    await expect(result).resolves.toEqual(mockResponse);
  });

  it('should send a POST request with the user payload to the API URL', async () => {
    const result = firstValueFrom(service.createUser(payload));

    const req = httpMock.expectOne(USERS_API_URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);

    req.flush(mockResponse, { status: 201, statusText: 'Created' });
    await expect(result).resolves.toEqual(mockResponse);
  });

  it('updates a user with PUT', async () => {
    const result = firstValueFrom(service.updateUser(7, payload));

    const req = httpMock.expectOne(`${USERS_API_URL}/7`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    req.flush({ ...mockResponse, id: 7 });

    await expect(result).resolves.toEqual({ ...mockResponse, id: 7 });
  });

  it('deletes a user and reads the backend flag', async () => {
    const result = firstValueFrom(service.deleteUser(7));

    const req = httpMock.expectOne(`${USERS_API_URL}/7`);
    expect(req.request.method).toBe('DELETE');
    req.flush({ deleted: true });

    await expect(result).resolves.toEqual({ deleted: true });
  });

  it('logs in through the auth endpoint and returns the JWT session', async () => {
    const credentials = { email: 'eduardo@example.com', password: 'password123' };
    const loginResponse = {
      token: 'signed.jwt.token',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: mockResponse,
    };
    const result = firstValueFrom(service.loginUser(credentials));

    const req = httpMock.expectOne(LOGIN_API_URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(credentials);
    req.flush(loginResponse);

    await expect(result).resolves.toEqual(loginResponse);
  });

  it('clears the current user on logout', () => {
    setCurrentUser(mockResponse);

    service.logout();

    expect(currentUser()).toBeNull();
    expect(window.localStorage.getItem('kocha-tracks.current-user')).toBeNull();
  });

  it('persists the logged-in user for refreshes and direct route loads', () => {
    setCurrentUser(mockResponse);

    expect(JSON.parse(window.localStorage.getItem('kocha-tracks.current-user') ?? 'null')).toEqual(mockResponse);
    expect(restoreCurrentUser()).toEqual(mockResponse);
  });

  it('maps a 404 to a friendly ApiError', async () => {
    const result = firstValueFrom(service.getUserById(99));

    httpMock.expectOne(`${USERS_API_URL}/99`).flush(
      { status: 404, message: 'User not found' },
      { status: 404, statusText: 'Not Found' },
    );

    await expect(result).rejects.toMatchObject({
      status: 404,
      message: expect.stringContaining('No encontramos'),
    });
  });

  it('maps a 429 to a friendly ApiError', async () => {
    const result = firstValueFrom(service.getAllUsers());

    httpMock.expectOne(USERS_API_URL).flush(
      { status: 429, message: 'Too many requests' },
      { status: 429, statusText: 'Too Many Requests' },
    );

    await expect(result).rejects.toMatchObject({
      status: 429,
      message: expect.stringContaining('Demasiadas peticiones'),
    });
  });
});
