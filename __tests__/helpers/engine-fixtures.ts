import type { Item } from '@/domain/closet-types';
import {
  suggestOutfits,
  type EngineInput,
  type OutfitSuggestions,
  type SuggestionResult,
} from '@/domain/outfit-engine';

let counter = 0;

/** A plain active white item. Pass an `id` for fixtures that read better with fixed ids. */
export function makeItem(patch: Partial<Item> = {}): Item {
  counter += 1;
  return {
    id: `item-${String(counter).padStart(4, '0')}`,
    userId: 'local-user',
    name: `Item ${counter}`,
    category: 'top',
    color: 'white',
    seasons: [],
    tags: [],
    weatherTags: [],
    brand: null,
    size: null,
    formality: null,
    status: 'active',
    notes: null,
    photoPath: null,
    thumbnailPath: null,
    lastWornOn: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...patch,
  };
}

/** One top, one bottom and one pair of shoes, all neutral and active. */
export function basicCloset(): Item[] {
  return [
    makeItem({ id: 'top-1', category: 'top' }),
    makeItem({ id: 'bottom-1', category: 'bottom', color: 'black' }),
    makeItem({ id: 'shoes-1', category: 'shoes', color: 'brown' }),
  ];
}

export const NOW = new Date('2026-06-15T09:00:00.000Z');

/** Runs the engine with neutral defaults: no weather, no occasion, no season. */
export function suggest(
  items: readonly Item[],
  overrides: Partial<EngineInput> = {},
): SuggestionResult {
  return suggestOutfits({
    items,
    weather: null,
    occasion: null,
    season: null,
    now: NOW,
    ...overrides,
  });
}

/** Like `suggest`, but fails the test if the engine found no outfit. */
export function suggestOk(
  items: readonly Item[],
  overrides: Partial<EngineInput> = {},
): OutfitSuggestions {
  const result = suggest(items, overrides);
  if (result.kind !== 'ok') throw new Error(`Expected outfits, got: ${result.message}`);
  return result;
}

export const idsOf = (items: readonly Item[]) => items.map((item) => item.id);
