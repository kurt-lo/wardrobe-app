import { LOCAL_USER_ID } from '@/domain/user';
import { LATEST_VERSION, migrate, MIGRATIONS, type Migration } from '@/data/migrations';

import { createTestDatabase } from '../helpers/test-database';

const TABLES = [
  'items',
  'outfits',
  'outfit_items',
  'ratings',
  'settings',
  'weather_cache',
  'ai_usage',
];

async function tableNames(db: ReturnType<typeof createTestDatabase>) {
  const rows = await db.all<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
  );
  return rows.map((r) => r.name).sort();
}

describe('migrations', () => {
  it('Migrations create the schema from an empty database', async () => {
    const db = createTestDatabase();
    expect(await tableNames(db)).toEqual([]);

    const version = await migrate(db);

    expect(version).toBe(LATEST_VERSION);
    expect(await tableNames(db)).toEqual([...TABLES].sort());
    const row = await db.first<{ user_version: number }>('PRAGMA user_version');
    expect(row?.user_version).toBe(LATEST_VERSION);
  });

  it('Migrations upgrade from a prior version and keep existing data', async () => {
    const db = createTestDatabase();
    const next: Migration = {
      version: MIGRATIONS.length + 1,
      sql: 'ALTER TABLE items ADD COLUMN test_flag INTEGER NOT NULL DEFAULT 0;',
    };

    await migrate(db); // the "prior" released version
    await db.run(
      `INSERT INTO items (id, user_id, name, category, color, created_at, updated_at)
       VALUES ('a', ?, 'Tee', 'top', 'white', 't', 't')`,
      [LOCAL_USER_ID],
    );

    const version = await migrate(db, [...MIGRATIONS, next]);

    expect(version).toBe(next.version);
    const item = await db.first<{ name: string; test_flag: number }>(
      "SELECT name, test_flag FROM items WHERE id = 'a'",
    );
    expect(item).toEqual({ name: 'Tee', test_flag: 0 });
  });

  it('Migrations are idempotent when already up to date', async () => {
    const db = createTestDatabase();
    await migrate(db);
    await expect(migrate(db)).resolves.toBe(LATEST_VERSION);
  });

  it('Migrations roll back a failing step and keep the old version', async () => {
    const db = createTestDatabase();
    await migrate(db);
    const broken: Migration = {
      version: MIGRATIONS.length + 1,
      sql: 'CREATE TABLE half_done (id TEXT); THIS IS NOT SQL;',
    };

    await expect(migrate(db, [...MIGRATIONS, broken])).rejects.toThrow();

    expect(await tableNames(db)).not.toContain('half_done');
    const row = await db.first<{ user_version: number }>('PRAGMA user_version');
    expect(row?.user_version).toBe(LATEST_VERSION);
  });

  it('Migrations refuse to run against a newer database (forward-only)', async () => {
    const db = createTestDatabase();
    await migrate(db);
    await db.exec(`PRAGMA user_version = ${LATEST_VERSION + 5}`);
    await expect(migrate(db)).rejects.toThrow(/forward-only/);
  });

  it('Migrations must be numbered 1, 2, 3 in order', async () => {
    const db = createTestDatabase();
    await expect(migrate(db, [{ version: 2, sql: 'SELECT 1' }])).rejects.toThrow(/in order/);
  });
});
