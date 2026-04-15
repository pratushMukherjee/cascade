import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export type Role = 'admin' | 'manager' | 'analyst';

export interface AccessTokenPayload {
  sub: number;
  role: Role;
  iss: string;
  iat: number;
  exp: number;
  typ: 'access';
}

export interface RefreshTokenPayload {
  sub: number;
  iss: string;
  iat: number;
  exp: number;
  typ: 'refresh';
}

const ACCESS_EXPIRES_SEC = 15 * 60;
const REFRESH_EXPIRES_SEC = 7 * 24 * 60 * 60;

export function signAccessToken(userId: number, role: Role, secret: string = config.jwtSecret): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: AccessTokenPayload = {
    sub: userId,
    role,
    iss: config.jwtIssuer,
    iat: now,
    exp: now + ACCESS_EXPIRES_SEC,
    typ: 'access',
  };
  return jwt.sign(payload, secret, { algorithm: 'HS256' });
}

export function signRefreshToken(userId: number, secret: string = config.jwtSecret): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: RefreshTokenPayload = {
    sub: userId,
    iss: config.jwtIssuer,
    iat: now,
    exp: now + REFRESH_EXPIRES_SEC,
    typ: 'refresh',
  };
  return jwt.sign(payload, secret, { algorithm: 'HS256' });
}

export function verifyAccessToken(token: string, secret: string = config.jwtSecret): AccessTokenPayload {
  const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
  if (typeof decoded === 'string') {
    throw new Error('unexpected token shape');
  }
  if ((decoded as AccessTokenPayload).typ !== 'access') {
    throw new Error('not an access token');
  }
  return decoded as AccessTokenPayload;
}

export function verifyRefreshToken(token: string, secret: string = config.jwtSecret): RefreshTokenPayload {
  const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
  if (typeof decoded === 'string') {
    throw new Error('unexpected token shape');
  }
  if ((decoded as RefreshTokenPayload).typ !== 'refresh') {
    throw new Error('not a refresh token');
  }
  return decoded as RefreshTokenPayload;
}
