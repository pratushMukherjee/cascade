import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import { signAccessToken, verifyAccessToken, signRefreshToken, verifyRefreshToken } from '../src/auth/jwt.js';
import { requireAuth, requireRole } from '../src/auth/middleware.js';

const SECRET = 'test-secret';

describe('jwt', () => {
  it('signs + verifies an access token round-trip', () => {
    const token = signAccessToken(42, 'manager', SECRET);
    const payload = verifyAccessToken(token, SECRET);
    expect(payload.sub).toBe(42);
    expect(payload.role).toBe('manager');
    expect(payload.typ).toBe('access');
  });

  it('signs + verifies a refresh token round-trip', () => {
    const token = signRefreshToken(99, SECRET);
    const payload = verifyRefreshToken(token, SECRET);
    expect(payload.sub).toBe(99);
    expect(payload.typ).toBe('refresh');
  });

  it('rejects a tampered token', () => {
    const token = signAccessToken(1, 'admin', SECRET);
    const tampered = token.replace(/.$/, (c) => (c === 'a' ? 'b' : 'a'));
    expect(() => verifyAccessToken(tampered, SECRET)).toThrow();
  });

  it('rejects an access token when asked for a refresh', () => {
    const token = signAccessToken(1, 'admin', SECRET);
    expect(() => verifyRefreshToken(token, SECRET)).toThrow(/not a refresh/);
  });
});

describe('auth middleware', () => {
  function app() {
    const a = express();
    a.use(express.json());
    a.get('/secret', requireAuth, (req, res) => res.json({ user: req.user }));
    a.get('/admin-only', requireAuth, requireRole('admin'), (_req, res) => res.json({ ok: true }));
    return a;
  }

  it('blocks request missing the Authorization header', async () => {
    const res = await request(app()).get('/secret');
    expect(res.status).toBe(401);
  });

  it('blocks request with malformed Authorization header', async () => {
    const res = await request(app()).get('/secret').set('Authorization', 'Basic xxx');
    expect(res.status).toBe(401);
  });

  it('allows request with a valid Bearer token', async () => {
    const token = signAccessToken(7, 'manager');
    const res = await request(app()).get('/secret').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.sub).toBe(7);
  });

  it('enforces requireRole', async () => {
    const manager = signAccessToken(1, 'manager');
    const admin = signAccessToken(2, 'admin');
    const forbidden = await request(app())
      .get('/admin-only')
      .set('Authorization', `Bearer ${manager}`);
    expect(forbidden.status).toBe(403);
    const ok = await request(app()).get('/admin-only').set('Authorization', `Bearer ${admin}`);
    expect(ok.status).toBe(200);
  });
});
