import { createRepositories, type Repositories } from '@/data';
import { migrate } from '@/data/migrations';
import type { Database } from '@/data/database';

import { createTestContext, createTestDatabase } from '../helpers/test-database';

let db: Database;
let repos: Repositories;

beforeEach(async () => {
  db = createTestDatabase();
  await migrate(db);
  const { newId, now } = createTestContext(db);
  repos = createRepositories(db, { newId, now });
});

const TEE = { name: 'White tee', category: 'top', color: 'white' } as const;
const JEANS = { name: 'Blue jeans', category: 'bottom', color: 'blue' } as const;

describe('item repository', () => {
  it('creates an item with defaults and reads it back', async () => {
    const item = await repos.items.create(TEE);

    expect(item).toMatchObject({
      ...TEE,
      status: 'active',
      seasons: [],
      tags: [],
      weatherTags: [],
      brand: null,
      size: null,
      formality: null,
      notes: null,
      photoPath: null,
      thumbnailPath: null,
      lastWornOn: null,
    });
    expect(await repos.items.get(item.id)).toEqual(item);
  });

  it('stores every optional attribute', async () => {
    const item = await repos.items.create({
      ...TEE,
      seasons: ['spring', 'summer'],
      tags: ['basic'],
      weatherTags: ['warm'],
      brand: 'Acme',
      size: 'M',
      formality: 'casual',
      status: 'in_laundry',
      notes: 'soft',
      photoPath: 'p.jpg',
      thumbnailPath: 't.jpg',
    });

    expect(item).toMatchObject({
      seasons: ['spring', 'summer'],
      tags: ['basic'],
      weatherTags: ['warm'],
      brand: 'Acme',
      size: 'M',
      formality: 'casual',
      status: 'in_laundry',
      notes: 'soft',
      photoPath: 'p.jpg',
      thumbnailPath: 't.jpg',
    });
  });

  it('returns null for an unknown item', async () => {
    expect(await repos.items.get('missing')).toBeNull();
  });

  it('lists items in creation order', async () => {
    const a = await repos.items.create(TEE);
    const b = await repos.items.create(JEANS);
    expect((await repos.items.list()).map((i) => i.id)).toEqual([a.id, b.id]);
  });

  it('updates only the fields given', async () => {
    const item = await repos.items.create({ ...TEE, brand: 'Acme' });

    const updated = await repos.items.update(item.id, {
      name: 'Grey tee',
      color: 'gray',
      category: 'top',
      seasons: ['winter'],
      tags: ['x'],
      weatherTags: ['waterproof'],
      size: 'L',
      formality: 'formal',
      status: 'damaged',
      notes: 'n',
      photoPath: 'p',
      thumbnailPath: 't',
      lastWornOn: '2026-01-02',
    });

    expect(updated).toMatchObject({
      name: 'Grey tee',
      color: 'gray',
      brand: 'Acme',
      seasons: ['winter'],
      tags: ['x'],
      weatherTags: ['waterproof'],
      size: 'L',
      formality: 'formal',
      status: 'damaged',
      notes: 'n',
      photoPath: 'p',
      thumbnailPath: 't',
      lastWornOn: '2026-01-02',
    });
  });

  it('clears an optional field when set to null', async () => {
    const item = await repos.items.create({ ...TEE, brand: 'Acme' });
    const updated = await repos.items.update(item.id, { brand: null });
    expect(updated?.brand).toBeNull();
  });

  it('returns null when updating an unknown item', async () => {
    expect(await repos.items.update('missing', { name: 'x' })).toBeNull();
  });

  it('deletes an item', async () => {
    const item = await repos.items.create(TEE);
    expect(await repos.items.delete(item.id)).toBe(true);
    expect(await repos.items.get(item.id)).toBeNull();
    expect(await repos.items.delete(item.id)).toBe(false);
  });

  it('rejects an unknown category or status', async () => {
    // @ts-expect-error invalid category on purpose
    await expect(repos.items.create({ ...TEE, category: 'hat' })).rejects.toThrow();
    // @ts-expect-error invalid status on purpose
    await expect(repos.items.create({ ...TEE, status: 'lost' })).rejects.toThrow();
  });
});

describe('outfit repository', () => {
  it('creates an outfit with item snapshots in order', async () => {
    const tee = await repos.items.create(TEE);
    const jeans = await repos.items.create(JEANS);

    const outfit = await repos.outfits.create({ occasion: 'work', itemIds: [tee.id, jeans.id] });

    expect(outfit).toMatchObject({ occasion: 'work', isFavorite: false });
    expect(outfit.items).toEqual([
      { itemId: tee.id, name: 'White tee', category: 'top', color: 'white' },
      { itemId: jeans.id, name: 'Blue jeans', category: 'bottom', color: 'blue' },
    ]);
    expect(await repos.outfits.get(outfit.id)).toEqual(outfit);
  });

  it('refuses an outfit that references a missing item and stores nothing', async () => {
    const tee = await repos.items.create(TEE);
    await expect(repos.outfits.create({ itemIds: [tee.id, 'ghost'] })).rejects.toThrow(/ghost/);
    expect(await repos.outfits.list()).toEqual([]);
  });

  it('returns null for an unknown outfit', async () => {
    expect(await repos.outfits.get('missing')).toBeNull();
  });

  it('marks favorites and lists them', async () => {
    const tee = await repos.items.create(TEE);
    const a = await repos.outfits.create({ itemIds: [tee.id] });
    const b = await repos.outfits.create({ itemIds: [tee.id] });

    expect((await repos.outfits.setFavorite(a.id, true))?.isFavorite).toBe(true);
    expect((await repos.outfits.list({ favoritesOnly: true })).map((o) => o.id)).toEqual([a.id]);
    expect((await repos.outfits.list()).map((o) => o.id)).toEqual([b.id, a.id]);

    expect((await repos.outfits.setFavorite(a.id, false))?.isFavorite).toBe(false);
    expect(await repos.outfits.setFavorite('missing', true)).toBeNull();
  });

  it('deletes an outfit with its item rows', async () => {
    const tee = await repos.items.create(TEE);
    const outfit = await repos.outfits.create({ itemIds: [tee.id] });

    expect(await repos.outfits.delete(outfit.id)).toBe(true);
    expect(await repos.outfits.get(outfit.id)).toBeNull();
    expect(await db.all('SELECT * FROM outfit_items')).toEqual([]);
    expect(await repos.outfits.delete(outfit.id)).toBe(false);
  });

  it('Outfit history survives item deletion', async () => {
    const tee = await repos.items.create(TEE);
    const outfit = await repos.outfits.create({ itemIds: [tee.id] });

    await repos.items.delete(tee.id);

    const stored = await repos.outfits.get(outfit.id);
    expect(stored?.items).toEqual([
      { itemId: null, name: 'White tee', category: 'top', color: 'white' },
    ]);
  });

  it('Outfit history keeps the snapshot after an item is renamed', async () => {
    const tee = await repos.items.create(TEE);
    const outfit = await repos.outfits.create({ itemIds: [tee.id] });

    await repos.items.update(tee.id, { name: 'Renamed' });

    expect((await repos.outfits.get(outfit.id))?.items[0].name).toBe('White tee');
  });
});

describe('rating repository', () => {
  const CONTEXT = { temperatureC: 12, rainProbability: 20, occasion: 'work' };

  it('creates a rating with its context and reads it back', async () => {
    const tee = await repos.items.create(TEE);
    const outfit = await repos.outfits.create({ itemIds: [tee.id] });

    const rating = await repos.ratings.create({
      value: 'liked',
      itemIds: [tee.id],
      context: CONTEXT,
      ratedOn: '2026-01-01',
      outfitId: outfit.id,
    });

    expect(rating).toMatchObject({
      value: 'liked',
      itemIds: [tee.id],
      context: CONTEXT,
      ratedOn: '2026-01-01',
      outfitId: outfit.id,
    });
    expect(await repos.ratings.get(rating.id)).toEqual(rating);
  });

  it('allows a rating with no outfit and returns null for an unknown id', async () => {
    const rating = await repos.ratings.create({
      value: 'worn',
      itemIds: [],
      context: { temperatureC: null, rainProbability: null, occasion: null },
      ratedOn: '2026-01-01',
    });
    expect(rating.outfitId).toBeNull();
    expect(await repos.ratings.get('missing')).toBeNull();
  });

  it('lists newest first', async () => {
    const make = (ratedOn: string) =>
      repos.ratings.create({ value: 'liked', itemIds: [], context: CONTEXT, ratedOn });
    const old = await make('2026-01-01');
    const recent = await make('2026-01-05');
    expect((await repos.ratings.list()).map((r) => r.id)).toEqual([recent.id, old.id]);
  });

  it('deletes a rating', async () => {
    const rating = await repos.ratings.create({
      value: 'disliked',
      itemIds: [],
      context: CONTEXT,
      ratedOn: '2026-01-01',
    });
    expect(await repos.ratings.delete(rating.id)).toBe(true);
    expect(await repos.ratings.list()).toEqual([]);
    expect(await repos.ratings.delete(rating.id)).toBe(false);
  });

  it('keeps a rating when its outfit or items are deleted', async () => {
    const tee = await repos.items.create(TEE);
    const outfit = await repos.outfits.create({ itemIds: [tee.id] });
    const rating = await repos.ratings.create({
      value: 'worn',
      itemIds: [tee.id],
      context: CONTEXT,
      ratedOn: '2026-01-01',
      outfitId: outfit.id,
    });

    await repos.items.delete(tee.id);
    await repos.outfits.delete(outfit.id);

    expect(await repos.ratings.get(rating.id)).toMatchObject({
      outfitId: null,
      itemIds: [tee.id],
    });
  });
});

describe('settings repository', () => {
  it('returns null for a missing key', async () => {
    expect(await repos.settings.get('city')).toBeNull();
  });

  it('sets, overwrites and reads a value', async () => {
    await repos.settings.set('cold_threshold_c', '10');
    await repos.settings.set('cold_threshold_c', '15');
    expect(await repos.settings.get('cold_threshold_c')).toBe('15');
  });

  it('lists all settings and deletes one', async () => {
    await repos.settings.set('b', '2');
    await repos.settings.set('a', '1');
    expect(await repos.settings.getAll()).toEqual({ a: '1', b: '2' });

    expect(await repos.settings.delete('a')).toBe(true);
    expect(await repos.settings.get('a')).toBeNull();
    expect(await repos.settings.delete('a')).toBe(false);
  });
});
