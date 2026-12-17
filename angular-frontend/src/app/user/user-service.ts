import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { catchApiError } from '../core/api/api-error.model';
import type { LoginResponse } from '../core/auth/auth.model';

export const USERS_API_URL = `${environment.apiBaseUrl}${API_ENDPOINTS.users.root}`;
export const LOGIN_API_URL = `${environment.apiBaseUrl}${API_ENDPOINTS.auth.login}`;

export interface CreateUserRequest {
  username: string;
  email?: string;
  password: string;
}

export interface LoginRequest {
  email?: string;
  username?: string;
  password: string;
}

export interface UserResponse {
  id: number;
  username: string;
  role: string;
  avatarUrl?: string | null;
}

export interface DeleteResponse {
  deleted: boolean;
}

const CURRENT_USER_STORAGE_KEY = 'kocha-tracks.current-user';

export function restoreCurrentUser(): UserResponse | null {
  if (typeof window === 'undefined') return null;
  try {
    // localStorage is available again after hard reloads and direct URL requests.
    // Migrate the earlier sessionStorage key once for users with an existing session.
    const stored = window.localStorage.getItem(CURRENT_USER_STORAGE_KEY)
      ?? window.sessionStorage.getItem(CURRENT_USER_STORAGE_KEY);
    if (!stored) return null;
    const user = JSON.parse(stored) as Partial<UserResponse>;
    if (typeof user.id !== 'number' || typeof user.username !== 'string' || typeof user.role !== 'string') {
      return null;
    }
    return user as UserResponse;
  } catch {
    return null;
  }
}

export const currentUser = signal<UserResponse | null>(null);

export function setCurrentUser(user: UserResponse | null): void {
  currentUser.set(user);
  if (typeof window === 'undefined') return;
  try {
    if (user) window.localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(user));
    else window.localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
    window.sessionStorage.removeItem(CURRENT_USER_STORAGE_KEY);
  } catch {
    // Keep the in-memory session usable when browser storage is unavailable.
  }
}

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly http = inject(HttpClient);
  readonly apiUrl = USERS_API_URL;
  readonly loginUrl = LOGIN_API_URL;

  getAllUsers(): Observable<UserResponse[]> {
    return this.http.get<UserResponse[]>(this.apiUrl).pipe(catchApiError());
  }

  getUserById(id: number): Observable<UserResponse> {
    return this.http
      .get<UserResponse>(`${this.apiUrl}/${id}`)
      .pipe(catchApiError());
  }

  createUser(userData: CreateUserRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(this.apiUrl, userData).pipe(catchApiError());
  }

  updateUser(id: number, userData: CreateUserRequest): Observable<UserResponse> {
    return this.http
      .put<UserResponse>(`${this.apiUrl}/${id}`, userData)
      .pipe(catchApiError());
  }

  deleteUser(id: number): Observable<DeleteResponse> {
    return this.http.delete<DeleteResponse>(`${this.apiUrl}/${id}`).pipe(catchApiError());
  }

  loginUser(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(this.loginUrl, credentials).pipe(catchApiError());
  }

  logout(): void {
    setCurrentUser(null);
  }
}
