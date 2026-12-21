import {
  PERF_DATABASE_NAME,
  perfSeedCount,
  seedForPerformance,
  THUMBNAIL_VARIANTS,
} from '@/services/perf-seed';

import { createTestApp } from '../helpers/test-app';

const thumbnails = async (variants: number) =>
  Array.from({ length: variants }, (_, i) => `file:///thumbs/${i}.jpg`);

describe('performance seeding', () => {
  it('fills the closet up to the target with thumbnails shared between items', async () => {
    const { repositories } = await createTestApp();
    const makeThumbnails = jest.fn(thumbnails);

    const added = await seedForPerformance({ items: repositories.items, makeThumbnails }, 60);

    expect(added).toBe(60);
    expect(makeThumbnails).toHaveBeenCalledWith(THUMBNAIL_VARIANTS);
    const items = await repositories.items.list();
    expect(items).toHaveLength(60);
    expect(items.every((item) => item.thumbnailPath?.startsWith('file:///thumbs/'))).toBe(true);
    expect(new Set(items.map((item) => item.thumbnailPath)).size).toBe(THUMBNAIL_VARIANTS);
    expect(items.every((item) => item.photoPath === null)).toBe(true);
  });

  it('keeps existing items and only adds what is missing', async () => {
    const { repositories } = await createTestApp();
    await repositories.items.create({ name: 'Mine', category: 'top', color: 'red' });
    const deps = { items: repositories.items, makeThumbnails: jest.fn(thumbnails) };

    expect(await seedForPerformance(deps, 11)).toBe(10);
    expect(await seedForPerformance(deps, 11)).toBe(0);
    expect(await seedForPerformance(deps, 5)).toBe(0);

    const names = (await repositories.items.list()).map((item) => item.name);
    expect(names).toHaveLength(11);
    expect(names).toContain('Mine');
    expect(deps.makeThumbnails).toHaveBeenCalledTimes(1); // not asked again when nothing is added
  });

  it('adds items without a thumbnail if no thumbnails could be made', async () => {
    const { repositories } = await createTestApp();
    await seedForPerformance({ items: repositories.items, makeThumbnails: async () => [] }, 3);
    const items = await repositories.items.list();
    expect(items.map((item) => item.thumbnailPath)).toEqual([null, null, null]);
  });

  it('keeps test items in a different database file from the real closet', () => {
    expect(PERF_DATABASE_NAME).toBe('wardrobe-perf.db');
    expect(PERF_DATABASE_NAME).not.toBe('wardrobe.db'); // the real closet's file
  });

  it('only a positive whole number in the build setting turns seeding on', () => {
    expect(perfSeedCount('1000')).toBe(1000);
    expect(perfSeedCount('0')).toBe(0);
    for (const value of [undefined, '', 'yes', '-5', '10.5', ' 20', '1e3']) {
      expect(perfSeedCount(value)).toBe(0);
    }
  });
});
