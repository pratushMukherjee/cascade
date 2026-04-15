import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applyMigrations, openDatabase, type DB } from '../src/db/client.js';
import { CampaignService } from '../src/campaigns/service.js';
import { BudgetExceededError, money } from '../src/money.js';
import Decimal from 'decimal.js';

function bootstrap(): { db: DB; service: CampaignService; ownerId: number } {
  const db = openDatabase(':memory:');
  applyMigrations(db);
  const info = db
    .prepare("INSERT INTO users (email, password_hash, role) VALUES ('t@x.com', 'h', 'manager')")
    .run();
  const service = new CampaignService(db);
  return { db, service, ownerId: Number(info.lastInsertRowid) };
}

describe('CampaignService', () => {
  let db: DB;
  let service: CampaignService;
  let ownerId: number;

  beforeEach(() => {
    ({ db, service, ownerId } = bootstrap());
  });

  afterEach(() => {
    db.close();
  });

  it('creates a campaign with Decimal budget', () => {
    const c = service.create({
      ownerId,
      name: 'Winter D2C',
      channel: 'meta',
      budget: money('10000.50'),
    });
    expect(c.id).toBeGreaterThan(0);
    expect(c.budget).toBeInstanceOf(Decimal);
    expect(c.budget.toString()).toBe('10000.5');
    expect(c.spent.toString()).toBe('0');
  });

  it('lists campaigns by owner', () => {
    service.create({ ownerId, name: 'A', channel: 'meta', budget: money('100') });
    service.create({ ownerId, name: 'B', channel: 'google', budget: money('200') });
    expect(service.list(ownerId)).toHaveLength(2);
  });

  it('records incremental spend', () => {
    const c = service.create({ ownerId, name: 'X', channel: 'google', budget: money('500') });
    const afterOne = service.recordSpend(c.id, money('100'));
    expect(afterOne.spent.toString()).toBe('100');
    const afterTwo = service.recordSpend(c.id, money('150'));
    expect(afterTwo.spent.toString()).toBe('250');
  });

  it('throws BudgetExceededError when spend would exceed budget', () => {
    const c = service.create({ ownerId, name: 'X', channel: 'google', budget: money('100') });
    service.recordSpend(c.id, money('90'));
    expect(() => service.recordSpend(c.id, money('25'))).toThrow(BudgetExceededError);
  });

  it('updates status through lifecycle', () => {
    const c = service.create({ ownerId, name: 'L', channel: 'tiktok', budget: money('500') });
    const active = service.updateStatus(c.id, 'active');
    expect(active.status).toBe('active');
    const paused = service.updateStatus(c.id, 'paused');
    expect(paused.status).toBe('paused');
  });

  it('stores money as string and re-parses with decimal precision', () => {
    const budget = money('12345.678901');
    const c = service.create({ ownerId, name: 'P', channel: 'linkedin', budget });
    const reloaded = service.get(c.id)!;
    expect(reloaded.budget.toString()).toBe('12345.678901');
    expect(reloaded.budget).toBeInstanceOf(Decimal);
  });
});
