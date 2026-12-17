import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import {
  currentUser,
  type LoginRequest,
  UserService,
} from '../../user/user-service';
import type { LoginResponse } from './auth.model';
import { AuthTokenService } from './auth-token.service';

@Injectable({
  providedIn: 'root',
})
export class AuthSessionService {
  private readonly userService = inject(UserService);
  private readonly tokenService = inject(AuthTokenService);

  readonly user = currentUser;
  readonly token = this.tokenService.token;
  readonly isAuthenticated = this.tokenService.isAuthenticated;

  constructor() {
    this.restoreSession();
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.userService.loginUser(credentials).pipe(
      tap((response) => {
        this.tokenService.save(response.token, response.user);
        currentUser.set(response.user);
      })
    );
  }

  restoreSession(): void {
    const user = this.tokenService.restoreSession();
    if (user) {
      currentUser.set(user);
    }
  }

  logout(): void {
    this.tokenService.clear();
    currentUser.set(null);
  }
}
