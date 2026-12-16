import { Injectable, computed, signal } from '@angular/core';
import type { AuthUser } from './auth.model';
import { isJwtExpired } from './jwt.util';

export const AUTH_STORAGE_KEY = 'kocha-tracks.auth.session';

interface StoredSession {
  token: string;
  user: AuthUser;
}

function getStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return typeof localStorage.getItem === 'function' ? localStorage : null;
  } catch {
    return null;
  }
}

function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') return false;

  const user = value as Record<string, unknown>;

  return (
    typeof user['id'] === 'number' &&
    typeof user['username'] === 'string' &&
    typeof user['role'] === 'string'
  );
}

function isStoredSession(value: unknown): value is StoredSession {
  if (!value || typeof value !== 'object') return false;

  const session = value as Record<string, unknown>;

  return typeof session['token'] === 'string' && isAuthUser(session['user']);
}

@Injectable({
  providedIn: 'root',
})
export class AuthTokenService {
  private readonly tokenState = signal<string | null>(null);

  readonly token = this.tokenState.asReadonly();

  readonly isAuthenticated = computed(() => {
    const token = this.tokenState();
    return token !== null && !isJwtExpired(token);
  });

  save(token: string, user: AuthUser): void {
    this.tokenState.set(token);

    const storage = getStorage();
    if (!storage) return;

    try {
      storage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token, user }));
    } catch {
      // Almacenamiento no disponible (modo privado o cuota llena).
    }
  }

  restoreSession(): AuthUser | null {
    const storage = getStorage();
    if (!storage) return null;

    const raw = storage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;

    try {
      const parsed: unknown = JSON.parse(raw);

      if (!isStoredSession(parsed) || isJwtExpired(parsed.token)) {
        this.clear();
        return null;
      }

      this.tokenState.set(parsed.token);
      return parsed.user;
    } catch {
      this.clear();
      return null;
    }
  }

  clear(): void {
    this.tokenState.set(null);

    const storage = getStorage();
    if (!storage) return;

    try {
      storage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Almacenamiento no disponible (modo privado o cuota llena).
    }
  }
}
