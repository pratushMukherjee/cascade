import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import type { DatabaseSync as DatabaseSyncType, StatementSync } from 'node:sqlite';

type DatabaseSyncCtor = new (path: string) => DatabaseSyncType;

const nodeRequire = createRequire(import.meta.url);
const sqlite = nodeRequire('node:sqlite') as typeof import('node:sqlite');
const DatabaseSync: DatabaseSyncCtor = sqlite.DatabaseSync;

export interface DB {
  exec(sql: string): void;
  prepare(sql: string): StatementSync;
  close(): void;
}

export function openDatabase(path: string): DB {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON');
  return db as unknown as DB;
}

export function applyMigrations(db: DB): void {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  const schemaPath = resolve(__dirname, 'schema.sql');
  const schema = readFileSync(schemaPath, 'utf-8');
  db.exec(schema);
}

export function seed(db: DB): void {
  const existing = db.prepare('SELECT COUNT(*) AS n FROM users').get() as
    | { n: number }
    | undefined;
  if (existing && existing.n > 0) return;
  const insertUser = db.prepare(
    'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
  );
  const admin = insertUser.run('admin@gr0.dev', 'dev-hash', 'admin');
  const manager = insertUser.run('manager@gr0.dev', 'dev-hash', 'manager');
  const insertCamp = db.prepare(
    'INSERT INTO campaigns (owner_id, name, channel, budget, status) VALUES (?, ?, ?, ?, ?)',
  );
  insertCamp.run(
    Number(admin.lastInsertRowid),
    'Winter D2C Prospecting',
    'meta',
    '10000.00',
    'active',
  );
  insertCamp.run(
    Number(manager.lastInsertRowid),
    'Q2 Search Brand',
    'google',
    '25000.00',
    'active',
  );
}
