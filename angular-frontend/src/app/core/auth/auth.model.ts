export interface AuthUser {
  id: number;
  username: string;
  role: string;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUser;
}

export interface JwtPayload {
  sub?: string;
  email?: string;
  username?: string;
  roles?: string[];
  iat?: number;
  exp?: number;
  [claim: string]: unknown;
}
