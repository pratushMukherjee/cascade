import type { DB } from '../db/client.js';
import { BudgetExceededError, Money, money } from '../money.js';

export type Channel = 'google' | 'meta' | 'tiktok' | 'linkedin';
export type Status = 'draft' | 'active' | 'paused' | 'completed';

export interface Campaign {
  id: number;
  ownerId: number;
  name: string;
  channel: Channel;
  budget: Money;
  spent: Money;
  status: Status;
  createdAt: string;
}

interface CampaignRow {
  id: number;
  owner_id: number;
  name: string;
  channel: Channel;
  budget: string;
  spent: string;
  status: Status;
  created_at: string;
}

function mapRow(row: CampaignRow): Campaign {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    channel: row.channel,
    budget: money(row.budget),
    spent: money(row.spent),
    status: row.status,
    createdAt: row.created_at,
  };
}

export class CampaignService {
  constructor(private readonly db: DB) {}

  create(input: {
    ownerId: number;
    name: string;
    channel: Channel;
    budget: Money;
  }): Campaign {
    const stmt = this.db.prepare(
      'INSERT INTO campaigns (owner_id, name, channel, budget) VALUES (?, ?, ?, ?)',
    );
    const res = stmt.run(input.ownerId, input.name, input.channel, input.budget.toString());
    return this.get(Number(res.lastInsertRowid))!;
  }

  get(id: number): Campaign | undefined {
    const row = this.db
      .prepare('SELECT * FROM campaigns WHERE id = ?')
      .get(id) as CampaignRow | undefined;
    return row ? mapRow(row) : undefined;
  }

  list(ownerId?: number): Campaign[] {
    const sql = ownerId
      ? 'SELECT * FROM campaigns WHERE owner_id = ? ORDER BY id DESC'
      : 'SELECT * FROM campaigns ORDER BY id DESC';
    const rows = (ownerId
      ? this.db.prepare(sql).all(ownerId)
      : this.db.prepare(sql).all()) as CampaignRow[];
    return rows.map(mapRow);
  }

  recordSpend(id: number, amount: Money): Campaign {
    const current = this.get(id);
    if (!current) throw new Error(`campaign ${id} not found`);
    const newSpent = current.spent.plus(amount);
    if (newSpent.gt(current.budget)) {
      throw new BudgetExceededError(current.budget, newSpent);
    }
    this.db
      .prepare('UPDATE campaigns SET spent = ? WHERE id = ?')
      .run(newSpent.toString(), id);
    return this.get(id)!;
  }

  updateStatus(id: number, status: Status): Campaign {
    this.db.prepare('UPDATE campaigns SET status = ? WHERE id = ?').run(status, id);
    const c = this.get(id);
    if (!c) throw new Error(`campaign ${id} not found`);
    return c;
  }
}
