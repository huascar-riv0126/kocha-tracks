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

export const currentUser = signal<UserResponse | null>(null);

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
    currentUser.set(null);
  }
}
