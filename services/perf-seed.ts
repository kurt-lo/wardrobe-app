import { perfSeedItem, thumbnailVariant } from '@/domain/perf-seed';
import type { Item } from '@/domain/closet-types';
import type { NewItem } from '@/data/item-repository';

/** Test runs keep their data in this database file, apart from the real closet. */
export const PERF_DATABASE_NAME = 'wardrobe-perf.db';

/** Number of different thumbnail files shared by the test items. */
export const THUMBNAIL_VARIANTS = 24;

export interface PerfSeedDeps {
  items: { list(): Promise<Item[]>; create(input: NewItem): Promise<Item> };
  /** Makes the thumbnail files and returns their paths, one per variant. */
  makeThumbnails(variants: number): Promise<string[]>;
}

/**
 * Adds test items until the closet holds `target`, for measuring performance on a device. Existing
 * items are kept. Returns how many were added; 0 when the closet already has enough.
 */
export async function seedForPerformance(deps: PerfSeedDeps, target: number): Promise<number> {
  const existing = (await deps.items.list()).length;
  if (target <= existing) return 0;
  const thumbnails = await deps.makeThumbnails(THUMBNAIL_VARIANTS);
  for (let index = existing; index < target; index += 1) {
    await deps.items.create({
      ...perfSeedItem(index),
      thumbnailPath: thumbnails[thumbnailVariant(index, thumbnails.length)] ?? null,
    });
  }
  return target - existing;
}

/**
 * How many test items a build asks for, from its EXPO_PUBLIC_PERF_SEED setting. Anything that is
 * not a positive whole number means none, so normal builds never seed.
 */
export function perfSeedCount(setting: string | undefined): number {
  if (setting === undefined || !/^\d+$/.test(setting)) return 0;
  return Number(setting);
}
