import type { Category, Formality, Item, ItemStatus, Season } from './closet-types';

/** 'default' is the normal closet list: every status except retired. */
export type StatusFilter = 'default' | ItemStatus;

export interface ClosetFilters {
  query: string;
  category: Category | null;
  color: string | null;
  season: Season | null;
  formality: Formality | null;
  status: StatusFilter;
}

export const DEFAULT_FILTERS: ClosetFilters = {
  query: '',
  category: null,
  color: null,
  season: null,
  formality: null,
  status: 'default',
};

/**
 * How many filters are narrowing the list: category, color, season, formality and a chosen status.
 * The search text is not counted because it stays visible, and the default status is not a filter.
 */
export function countActiveFilters(filters: ClosetFilters): number {
  return [
    filters.category !== null,
    filters.color !== null,
    filters.season !== null,
    filters.formality !== null,
    filters.status !== 'default',
  ].filter(Boolean).length;
}

const sameText = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function matchesQuery(item: Item, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (needle === '') return true;
  return [item.name, item.brand ?? '', ...item.tags].some((field) =>
    field.toLowerCase().includes(needle),
  );
}

function matchesStatus(item: Item, status: StatusFilter): boolean {
  return status === 'default' ? item.status !== 'retired' : item.status === status;
}

/**
 * Searches name, brand and tags (not weather tags or notes) and narrows by the selected filters.
 * An item with no season matches every season filter, as it is eligible in every season.
 */
export function filterItems(items: readonly Item[], filters: ClosetFilters): Item[] {
  return items.filter(
    (item) =>
      matchesStatus(item, filters.status) &&
      matchesQuery(item, filters.query) &&
      (filters.category === null || item.category === filters.category) &&
      (filters.color === null || sameText(item.color, filters.color)) &&
      (filters.season === null ||
        item.seasons.length === 0 ||
        item.seasons.includes(filters.season)) &&
      (filters.formality === null || item.formality === filters.formality),
  );
}

/** Colors present in the closet, for the color filter. Case-insensitive, sorted. */
export function distinctColors(items: readonly Item[]): string[] {
  const byKey = new Map<string, string>();
  for (const item of items) {
    const key = item.color.toLowerCase();
    if (!byKey.has(key)) byKey.set(key, item.color);
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
}

/** Only active items are ever suggested. In laundry, damaged and retired items are excluded. */
export function isEligibleForSuggestions(item: Pick<Item, 'status'>): boolean {
  return item.status === 'active';
}
