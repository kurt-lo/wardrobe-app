import { createRepositories } from '@/data';
import { AiUsageRepository } from '@/data/ai-usage-repository';
import {
  loadDailyCap,
  hasAcceptedPhotoNotice,
  saveDailyCap,
  acceptPhotoNotice,
} from '@/data/ai-settings';
import { migrate } from '@/data/migrations';
import { DEFAULT_DAILY_CAP } from '@/domain/ai-usage';

import { createTestContext, createTestDatabase } from '../helpers/test-database';

async function setup() {
  const db = createTestDatabase();
  await migrate(db);
  const repositories = createRepositories(db, createTestContext(db));
  return { db, repositories, usage: repositories.aiUsage };
}

describe('Daily call cap (storage)', () => {
  it('Cap reached: allows calls up to the cap and then refuses', async () => {
    const { usage } = await setup();

    expect(await usage.tryConsume('2026-06-15', 2)).toBe(true);
    expect(await usage.tryConsume('2026-06-15', 2)).toBe(true);
    expect(await usage.tryConsume('2026-06-15', 2)).toBe(false);

    expect(await usage.calls('2026-06-15')).toBe(2);
  });

  it('a refused call is not counted', async () => {
    const { usage } = await setup();
    await usage.tryConsume('2026-06-15', 1);
    await usage.tryConsume('2026-06-15', 1);
    expect(await usage.calls('2026-06-15')).toBe(1);
  });

  it('New day: the count starts again at zero when the local date changes', async () => {
    const { usage } = await setup();
    await usage.tryConsume('2026-06-15', 1);
    expect(await usage.tryConsume('2026-06-15', 1)).toBe(false);

    expect(await usage.calls('2026-06-16')).toBe(0);
    expect(await usage.tryConsume('2026-06-16', 1)).toBe(true);
  });

  it('forgets earlier days so the table stays small', async () => {
    const { db, usage } = await setup();
    await usage.tryConsume('2026-06-13', 5);
    await usage.tryConsume('2026-06-14', 5);
    await usage.tryConsume('2026-06-15', 5);

    expect(await db.all('SELECT day FROM ai_usage ORDER BY day')).toEqual([{ day: '2026-06-15' }]);
  });

  it('a lower cap applies immediately to calls already made today', async () => {
    const { usage } = await setup();
    await usage.tryConsume('2026-06-15', 10);
    await usage.tryConsume('2026-06-15', 10);
    await usage.tryConsume('2026-06-15', 10);

    expect(await usage.tryConsume('2026-06-15', 2)).toBe(false);
  });

  it('can count a call while another transaction is open, as when the user acts during an AI request', async () => {
    const { db, usage, repositories } = await setup();
    const item = await repositories.items.create({ name: 'Tee', category: 'top', color: 'white' });

    const results = await Promise.all([
      repositories.outfits.create({ occasion: null, itemIds: [item.id] }), // opens a transaction
      usage.tryConsume('2026-06-15', 5),
      usage.tryConsume('2026-06-15', 5),
    ]);

    expect(results.slice(1)).toEqual([true, true]);
    expect(await usage.calls('2026-06-15')).toBe(2);
    expect(await db.all('SELECT id FROM outfits')).toHaveLength(1);
  });

  it('never allows more calls than the cap, even when asked at the same moment', async () => {
    const { usage } = await setup();

    const results = await Promise.all(
      Array.from({ length: 6 }, () => usage.tryConsume('2026-06-15', 3)),
    );

    expect(results.filter(Boolean)).toHaveLength(3);
    expect(await usage.calls('2026-06-15')).toBe(3);
  });

  it('refuses everything for a cap below one', async () => {
    const { usage } = await setup();
    expect(await usage.tryConsume('2026-06-15', 0)).toBe(false);
    expect(await usage.calls('2026-06-15')).toBe(0);
  });

  it('keeps each owner count separate and stores the owner on the row', async () => {
    const { db } = await setup();
    const mine = new AiUsageRepository({ ...createTestContext(db), userId: 'me' });
    const other = new AiUsageRepository({ ...createTestContext(db), userId: 'other' });

    await mine.tryConsume('2026-06-15', 1);

    expect(await other.calls('2026-06-15')).toBe(0);
    expect(await other.tryConsume('2026-06-15', 1)).toBe(true);
    expect(await db.all('SELECT user_id FROM ai_usage ORDER BY user_id')).toEqual([
      { user_id: 'me' },
      { user_id: 'other' },
    ]);
  });
});

describe('AI settings', () => {
  it('uses the default cap until one is saved, and saves a valid one', async () => {
    const { repositories } = await setup();
    expect(await loadDailyCap(repositories.settings)).toBe(DEFAULT_DAILY_CAP);

    expect(await saveDailyCap(repositories.settings, '4')).toEqual({ valid: true, cap: 4 });
    expect(await loadDailyCap(repositories.settings)).toBe(4);
  });

  it('does not save an invalid cap, so the earlier one stays', async () => {
    const { repositories } = await setup();
    await saveDailyCap(repositories.settings, 4);

    const result = await saveDailyCap(repositories.settings, '0');

    expect(result.valid).toBe(false);
    expect(await loadDailyCap(repositories.settings)).toBe(4);
  });

  it('falls back to the default for a damaged saved cap', async () => {
    const { repositories } = await setup();
    await repositories.settings.set('ai_daily_cap', 'lots');
    expect(await loadDailyCap(repositories.settings)).toBe(DEFAULT_DAILY_CAP);
  });

  it('remembers that the photo notice was accepted', async () => {
    const { repositories } = await setup();
    expect(await hasAcceptedPhotoNotice(repositories.settings)).toBe(false);
    await acceptPhotoNotice(repositories.settings);
    expect(await hasAcceptedPhotoNotice(repositories.settings)).toBe(true);
  });
});
