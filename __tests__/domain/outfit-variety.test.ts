import type { Category, Item } from '@/domain/closet-types';
import {
  mainItems,
  MAX_USES_PER_MAIN_ITEM,
  outfitKey,
  suggestOutfits,
  type SuggestedOutfit,
} from '@/domain/outfit-engine';

import { makeItem } from '../helpers/engine-fixtures';

const make = (category: Category, count: number): Item[] =>
  Array.from({ length: count }, (_, i) => makeItem({ id: `${category}-${i}`, category }));

function varied(items: Item[], extra: { rejected?: ReadonlySet<string>; limit?: number } = {}) {
  const result = suggestOutfits({
    items,
    weather: null,
    occasion: null,
    season: null,
    now: new Date(2026, 5, 15),
    varied: true,
    limit: 10,
    ...extra,
  });
  if (result.kind !== 'ok') throw new Error(result.message);
  return result.outfits;
}

const pairing = (outfit: SuggestedOutfit) => outfitKey(mainItems(outfit.items));
const usesOf = (outfits: SuggestedOutfit[]) => {
  const uses = new Map<string, number>();
  for (const { id } of outfits.flatMap(({ items }) => mainItems(items))) {
    uses.set(id, (uses.get(id) ?? 0) + 1);
  }
  return [...uses.values()];
};

describe('Varied outfits', () => {
  it('No near copies: one dress with several shoes appears once', () => {
    expect(varied([...make('dress', 1), ...make('shoes', 6)])).toHaveLength(1);
  });

  it('No near copies: every outfit has its own pairing', () => {
    const outfits = varied([
      ...make('top', 6),
      ...make('bottom', 6),
      ...make('dress', 3),
      ...make('shoes', 5),
    ]);
    expect(outfits).toHaveLength(10);
    expect(new Set(outfits.map(pairing)).size).toBe(10);
  });

  it('Clothes spread out: no top or bottom is used more than twice', () => {
    const outfits = varied([...make('top', 6), ...make('bottom', 6), ...make('shoes', 3)]);
    expect(outfits).toHaveLength(10);
    expect(Math.max(...usesOf(outfits))).toBeLessThanOrEqual(MAX_USES_PER_MAIN_ITEM);
  });

  it('Small closet: every pairing is shown, even when a bottom repeats', () => {
    const outfits = varied([...make('top', 5), ...make('bottom', 1), ...make('shoes', 2)]);
    expect(outfits).toHaveLength(5);
  });

  it('a rejected pairing does not come straight back with other shoes', () => {
    const items = [...make('top', 2), ...make('bottom', 1), ...make('shoes', 3)];
    const [first] = varied(items);
    const next = varied(items, { rejected: new Set([first.key]) });
    expect(next.map(pairing)).not.toContain(pairing(first));
  });

  it('a rejected pairing comes back with other shoes when nothing else is left', () => {
    const items = [...make('dress', 1), ...make('shoes', 2)];
    const [first] = varied(items);
    const [next] = varied(items, { rejected: new Set([first.key]) });
    expect(pairing(next)).toBe(pairing(first));
    expect(next.key).not.toBe(first.key);
  });
});
