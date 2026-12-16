import type { JwtPayload } from './auth.model';

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padding = (4 - (normalized.length % 4)) % 4;
  return globalThis.atob(normalized.padEnd(normalized.length + padding, '='));
}

export function decodeJwt(token: string): JwtPayload | null {
  try {
    const segments = token.split('.');
    if (segments.length !== 3 || !segments[1]) return null;

    const binary = decodeBase64Url(segments[1]);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));

    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return null;
    }

    return parsed as JwtPayload;
  } catch {
    return null;
  }
}

export function isJwtExpired(token: string, now: number = Date.now()): boolean {
  const payload = decodeJwt(token);

  return (
    payload === null ||
    typeof payload.exp !== 'number' ||
    payload.exp * 1000 <= now
  );
}
