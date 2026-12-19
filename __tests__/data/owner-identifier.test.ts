import { createRepositories } from '@/data';
import { migrate } from '@/data/migrations';
import { LOCAL_USER_ID } from '@/domain/user';

import { createTestDatabase } from '../helpers/test-database';

// The native module is auto-mocked by jest-expo and returns nothing; use Node's generator instead.
jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const TABLES = [
  'items',
  'outfits',
  'outfit_items',
  'ratings',
  'settings',
  'weather_cache',
  'ai_usage',
];

async function userIdsIn(db: ReturnType<typeof createTestDatabase>, table: string) {
  const rows = await db.all<{ user_id: string }>(`SELECT DISTINCT user_id FROM ${table}`);
  return rows.map((r) => r.user_id);
}

describe('Owner identifier on records', () => {
  it('Record created: any record created carries the local user identifier', async () => {
    const db = createTestDatabase();
    await migrate(db);
    // Default context: real id generator, real clock, default user.
    const repos = createRepositories(db);

    const item = await repos.items.create({ name: 'Tee', category: 'top', color: 'white' });
    const outfit = await repos.outfits.create({ itemIds: [item.id] });
    const rating = await repos.ratings.create({
      value: 'liked',
      itemIds: [item.id],
      context: { temperatureC: 12, rainProbability: null, occasion: 'work' },
      ratedOn: '2026-01-01',
      outfitId: outfit.id,
    });
    await repos.settings.set('city', 'Oslo');
    // weather_cache and ai_usage get their repositories in later task groups.
    await db.run(
      "INSERT INTO weather_cache (id, user_id, location_key, payload, fetched_at) VALUES ('w', ?, 'oslo', '{}', 't')",
      [LOCAL_USER_ID],
    );
    await db.run("INSERT INTO ai_usage (user_id, day, calls) VALUES (?, '2026-01-01', 1)", [
      LOCAL_USER_ID,
    ]);

    expect(LOCAL_USER_ID).toBe('local-user');
    expect(item.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(item.userId).toBe(LOCAL_USER_ID);
    expect(outfit.userId).toBe(LOCAL_USER_ID);
    expect(rating.userId).toBe(LOCAL_USER_ID);
    for (const table of TABLES) {
      expect({ table, userIds: await userIdsIn(db, table) }).toEqual({
        table,
        userIds: [LOCAL_USER_ID],
      });
    }
  });

  it('Record created: the schema refuses a record with no user identifier', async () => {
    const db = createTestDatabase();
    await migrate(db);

    for (const table of TABLES) {
      const columns = await db.all<{ name: string; notnull: number }>(
        `PRAGMA table_info(${table})`,
      );
      const userId = columns.find((c) => c.name === 'user_id');
      expect({ table, notNull: userId?.notnull }).toEqual({ table, notNull: 1 });
    }
  });

  it('Record created: repositories only see records of their own user', async () => {
    const db = createTestDatabase();
    await migrate(db);
    const mine = createRepositories(db);
    const theirs = createRepositories(db, { userId: 'someone-else' });

    const item = await mine.items.create({ name: 'Tee', category: 'top', color: 'white' });

    expect(await theirs.items.get(item.id)).toBeNull();
    expect(await theirs.items.list()).toEqual([]);
    expect(await theirs.items.delete(item.id)).toBe(false);
  });
});
