import type { RepositoryContext } from './repository-context';

/** String key-value settings. Typed accessors (thresholds, city, caps) are built on top later. */
export class SettingsRepository {
  constructor(private readonly ctx: RepositoryContext) {}

  async get(key: string): Promise<string | null> {
    const row = await this.ctx.db.first<{ value: string }>(
      'SELECT value FROM settings WHERE user_id = ? AND key = ?',
      [this.ctx.userId, key],
    );
    return row?.value ?? null;
  }

  async set(key: string, value: string): Promise<void> {
    await this.ctx.db.run(
      `INSERT INTO settings (user_id, key, value) VALUES (?, ?, ?)
       ON CONFLICT (user_id, key) DO UPDATE SET value = excluded.value`,
      [this.ctx.userId, key, value],
    );
  }

  async delete(key: string): Promise<boolean> {
    const { changes } = await this.ctx.db.run(
      'DELETE FROM settings WHERE user_id = ? AND key = ?',
      [this.ctx.userId, key],
    );
    return changes > 0;
  }

  async getAll(): Promise<Record<string, string>> {
    const rows = await this.ctx.db.all<{ key: string; value: string }>(
      'SELECT key, value FROM settings WHERE user_id = ? ORDER BY key',
      [this.ctx.userId],
    );
    return Object.fromEntries(rows.map((row) => [row.key, row.value]));
  }
}
