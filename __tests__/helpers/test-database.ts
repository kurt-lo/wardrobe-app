import { DatabaseSync } from 'node:sqlite';

import type { Database, SqlValue } from '@/data/database';

/** In-memory SQLite (Node's built-in) behind the same interface the app uses. No network, no device. */
export function createTestDatabase(): Database {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON');

  const db: Database = {
    async exec(sql) {
      sqlite.exec(sql);
    },
    async run(sql, params = []) {
      const { changes } = sqlite.prepare(sql).run(...params);
      return { changes: Number(changes) };
    },
    async all<T>(sql: string, params: SqlValue[] = []) {
      return sqlite.prepare(sql).all(...params) as T[];
    },
    async first<T>(sql: string, params: SqlValue[] = []) {
      return (sqlite.prepare(sql).get(...params) as T | undefined) ?? null;
    },
    async transaction<T>(task: () => Promise<T>) {
      sqlite.exec('BEGIN');
      try {
        const result = await task();
        sqlite.exec('COMMIT');
        return result;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return db;
}

/** Deterministic ids and clock for repository tests. */
export function createTestContext(db: Database) {
  let counter = 0;
  return {
    db,
    newId: () => `id-${++counter}`,
    now: () => '2026-01-01T00:00:00.000Z',
  };
}

/** A stand-in for the `expo-sqlite` native database, backed by node:sqlite. */
export function createFakeNativeDatabase() {
  const sqlite = new DatabaseSync(':memory:');
  const calls: string[] = [];
  return {
    calls,
    async execAsync(sql: string) {
      calls.push(sql);
      sqlite.exec(sql);
    },
    async runAsync(sql: string, params: SqlValue[]) {
      const { changes, lastInsertRowid } = sqlite.prepare(sql).run(...params);
      return { changes: Number(changes), lastInsertRowId: Number(lastInsertRowid) };
    },
    async getAllAsync(sql: string, params: SqlValue[]) {
      return sqlite.prepare(sql).all(...params);
    },
    async getFirstAsync(sql: string, params: SqlValue[]) {
      return sqlite.prepare(sql).get(...params) ?? null;
    },
    async withTransactionAsync(task: () => Promise<void>) {
      sqlite.exec('BEGIN');
      try {
        await task();
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
