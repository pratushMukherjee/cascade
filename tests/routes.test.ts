import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/index.js';
import { signAccessToken } from '../src/auth/jwt.js';

function authHeader(userId = 1, role: 'admin' | 'manager' | 'analyst' = 'manager') {
  return { Authorization: `Bearer ${signAccessToken(userId, role)}` };
}

describe('HTTP routes', () => {
  it('GET /health returns ok', async () => {
    const app = createApp(':memory:');
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /campaigns requires auth (401) and allows with token (200)', async () => {
    const app = createApp(':memory:');
    const unauth = await request(app).get('/campaigns');
    expect(unauth.status).toBe(401);
    const auth = await request(app).get('/campaigns').set(authHeader(1, 'admin'));
    expect(auth.status).toBe(200);
    expect(Array.isArray(auth.body)).toBe(true);
  });

  it('POST /campaigns creates a campaign', async () => {
    const app = createApp(':memory:');
    const res = await request(app)
      .post('/campaigns')
      .set(authHeader(1, 'admin'))
      .send({ name: 'Test', channel: 'meta', budget: '1000.00' });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Test');
    expect(res.body.budget).toBe('1000');
  });

  it('POST /campaigns/:id/spend enforces budget', async () => {
    const app = createApp(':memory:');
    const created = await request(app)
      .post('/campaigns')
      .set(authHeader(1, 'admin'))
      .send({ name: 'T', channel: 'meta', budget: '100' });
    const id = created.body.id;
    const ok = await request(app)
      .post(`/campaigns/${id}/spend`)
      .set(authHeader(1, 'admin'))
      .send({ amount: '50' });
    expect(ok.status).toBe(200);
    const over = await request(app)
      .post(`/campaigns/${id}/spend`)
      .set(authHeader(1, 'admin'))
      .send({ amount: '75' });
    expect(over.status).toBe(409);
  });

  it('POST /voice/brief returns a stub clip', async () => {
    const app = createApp(':memory:');
    const res = await request(app).post('/voice/brief').send({ text: 'hello world' });
    expect(res.status).toBe(200);
    expect(res.body.provider).toBe('stub');
    expect(res.body.audioUrl).toMatch(/stub:\/\//);
  });

  it('POST /creative/analyze returns tags', async () => {
    const app = createApp(':memory:');
    const res = await request(app)
      .post('/creative/analyze')
      .send({ url: 'https://cdn.gr0.dev/a.jpg' });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.tags)).toBe(true);
  });
});
