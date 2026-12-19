import type { RepositoryContext } from './repository-context';

/** How many AI calls were made on each local day (YYYY-MM-DD). */
export class AiUsageRepository {
  constructor(private readonly ctx: RepositoryContext) {}

  async calls(day: string): Promise<number> {
    const row = await this.ctx.db.first<{ calls: number }>(
      'SELECT calls FROM ai_usage WHERE user_id = ? AND day = ?',
      [this.ctx.userId, day],
    );
    return row?.calls ?? 0;
  }

  /**
   * Counts one call for `day` and returns true, unless `cap` calls were already made that day, in
   * which case nothing is counted and it returns false. Earlier days are forgotten.
   *
   * This is one conditional statement, not a transaction: it is atomic by itself, and it can run
   * while the user's own action holds a transaction open (a transaction cannot start inside another).
   */
  async tryConsume(day: string, cap: number): Promise<boolean> {
    if (cap < 1) return false;
    await this.ctx.db.run('DELETE FROM ai_usage WHERE user_id = ? AND day < ?', [
      this.ctx.userId,
      day,
    ]);
    const { changes } = await this.ctx.db.run(
      `INSERT INTO ai_usage (user_id, day, calls) VALUES (?, ?, 1)
       ON CONFLICT (user_id, day) DO UPDATE SET calls = calls + 1 WHERE calls < ?`,
      [this.ctx.userId, day, cap],
    );
    return changes > 0;
  }
}
