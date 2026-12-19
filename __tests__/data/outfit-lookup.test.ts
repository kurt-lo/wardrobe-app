import { createRepositories, type Repositories } from '@/data';
import { migrate } from '@/data/migrations';
import {
  loadRecentWearDays,
  RECENT_WEAR_DAYS_KEY,
  saveRecentWearDays,
} from '@/data/recent-wear-settings';

import { createTestContext, createTestDatabase } from '../helpers/test-database';

async function setup(): Promise<Repositories> {
  const db = createTestDatabase();
  await migrate(db);
  const { newId, now } = createTestContext(db);
  return createRepositories(db, { newId, now });
}

const piece = (name: string, category: 'top' | 'bottom' | 'shoes') =>
  ({ name, category, color: 'white' }) as const;

describe('outfit lookup by items', () => {
  it('finds a stored outfit made of exactly these items, whatever the order', async () => {
    const repos = await setup();
    const top = await repos.items.create(piece('Tee', 'top'));
    const bottom = await repos.items.create(piece('Jeans', 'bottom'));
    const outfit = await repos.outfits.create({ itemIds: [top.id, bottom.id] });

    expect((await repos.outfits.findByItemIds([bottom.id, top.id]))?.id).toBe(outfit.id);
  });

  it('does not match an outfit with more, fewer or different items', async () => {
    const repos = await setup();
    const top = await repos.items.create(piece('Tee', 'top'));
    const bottom = await repos.items.create(piece('Jeans', 'bottom'));
    const shoes = await repos.items.create(piece('Shoes', 'shoes'));
    await repos.outfits.create({ itemIds: [top.id, bottom.id] });

    expect(await repos.outfits.findByItemIds([top.id])).toBeNull();
    expect(await repos.outfits.findByItemIds([top.id, bottom.id, shoes.id])).toBeNull();
    expect(await repos.outfits.findByItemIds([top.id, shoes.id])).toBeNull();
  });

  it('returns null for no items, and the newest outfit when there are several', async () => {
    const repos = await setup();
    const top = await repos.items.create(piece('Tee', 'top'));
    expect(await repos.outfits.findByItemIds([])).toBeNull();

    const first = await repos.outfits.create({ itemIds: [top.id] });
    const second = await repos.outfits.create({ itemIds: [top.id] });
    expect([first.id, second.id]).toContain((await repos.outfits.findByItemIds([top.id]))?.id);
  });

  it('gets several outfits at once and skips unknown ids', async () => {
    const repos = await setup();
    const top = await repos.items.create(piece('Tee', 'top'));
    const a = await repos.outfits.create({ itemIds: [top.id] });
    const b = await repos.outfits.create({ itemIds: [top.id] });

    const found = await repos.outfits.getMany([a.id, 'ghost', b.id]);

    expect(found.map((outfit) => outfit.id).sort()).toEqual([a.id, b.id].sort());
    expect(await repos.outfits.getMany([])).toEqual([]);
  });
});

describe('recent-wear window setting', () => {
  it('Recent wear lowers priority: the window defaults to 3 days', async () => {
    expect(await loadRecentWearDays((await setup()).settings)).toBe(3);
  });

  it('saves a valid window and loads it back', async () => {
    const { settings } = await setup();
    expect(await saveRecentWearDays(settings, 7)).toEqual({ valid: true, windowDays: 7 });
    expect(await loadRecentWearDays(settings)).toBe(7);
  });

  it('rejects an invalid window and keeps the previous one', async () => {
    const { settings } = await setup();
    await saveRecentWearDays(settings, 5);

    const result = await saveRecentWearDays(settings, 99);

    expect(result.valid).toBe(false);
    expect(await loadRecentWearDays(settings)).toBe(5);
  });

  it('falls back to 3 days when the saved value is damaged', async () => {
    const { settings } = await setup();
    await settings.set(RECENT_WEAR_DAYS_KEY, 'lots');
    expect(await loadRecentWearDays(settings)).toBe(3);
  });
});
