import { openExpoDatabase } from '@/data/expo-database';
import { migrate } from '@/data/migrations';

import { createFakeNativeDatabase } from '../helpers/test-database';

const mockNative = createFakeNativeDatabase();
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => mockNative),
}));

describe('expo database adapter', () => {
  it('enables foreign keys, then runs queries and migrations through expo-sqlite', async () => {
    const db = await openExpoDatabase('test.db');
    expect(mockNative.calls[0]).toContain('foreign_keys = ON');

    await migrate(db);
    await db.run("INSERT INTO settings (user_id, key, value) VALUES ('u', 'k', 'v')");
    await db.run('INSERT INTO settings (user_id, key, value) VALUES (?, ?, ?)', ['u', 'k2', 'v2']);

    expect(await db.first('SELECT value FROM settings WHERE key = ?', ['k'])).toEqual({
      value: 'v',
    });
    expect(await db.all('SELECT key FROM settings ORDER BY key')).toEqual([
      { key: 'k' },
      { key: 'k2' },
    ]);
    expect(await db.first('SELECT * FROM settings WHERE key = ?', ['none'])).toBeNull();
  });

  it('rolls back a transaction that throws', async () => {
    const db = await openExpoDatabase();
    await migrate(db);

    await expect(
      db.transaction(async () => {
        await db.run("INSERT INTO settings (user_id, key, value) VALUES ('u', 'tx', '1')");
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect(await db.first('SELECT * FROM settings WHERE key = ?', ['tx'])).toBeNull();
  });
});
