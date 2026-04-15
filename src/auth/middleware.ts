import type { NextFunction, Request, Response } from 'express';
import { AccessTokenPayload, Role, verifyAccessToken } from './jwt.js';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AccessTokenPayload;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.header('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    res.status(401).json({ error: 'missing or malformed Authorization header' });
    return;
  }
  try {
    req.user = verifyAccessToken(token);
    next();
  } catch (err) {
    res.status(401).json({ error: 'invalid token', detail: (err as Error).message });
  }
}

export function requireRole(...roles: readonly Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'not authenticated' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'forbidden', required_roles: roles });
      return;
    }
    next();
  };
}
