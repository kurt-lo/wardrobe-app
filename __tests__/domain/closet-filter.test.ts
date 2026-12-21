import {
  countActiveFilters,
  DEFAULT_FILTERS,
  distinctColors,
  filterItems,
  isEligibleForSuggestions,
} from '@/domain/closet-filter';
import type { Item } from '@/domain/closet-types';

let counter = 0;
function item(patch: Partial<Item>): Item {
  counter += 1;
  return {
    id: `item-${counter}`,
    userId: 'u',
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
    createdAt: 'c',
    updatedAt: 'u',
    ...patch,
  };
}

const ids = (items: Item[]) => items.map((i) => i.id);

describe('Browse, search and filter', () => {
  const shoes = item({ id: 'shoes', category: 'shoes', name: 'Runners' });
  const tee = item({ id: 'tee', category: 'top', name: 'Tee', tags: ['Cozy'], brand: 'Acme' });
  const jeans = item({ id: 'jeans', category: 'bottom', name: 'Jeans', color: 'Blue' });
  const all = [shoes, tee, jeans];

  it('lists every item when no filter is set', () => {
    expect(ids(filterItems(all, DEFAULT_FILTERS))).toEqual(['shoes', 'tee', 'jeans']);
  });

  it('Filter by category: only items in category shoes are listed', () => {
    expect(ids(filterItems(all, { ...DEFAULT_FILTERS, category: 'shoes' }))).toEqual(['shoes']);
  });

  it('Search offline: searching by a tag lists the matching items', () => {
    expect(ids(filterItems(all, { ...DEFAULT_FILTERS, query: 'cozy' }))).toEqual(['tee']);
  });

  it('searches by name and by brand, ignoring case and surrounding spaces', () => {
    expect(ids(filterItems(all, { ...DEFAULT_FILTERS, query: ' RUNN ' }))).toEqual(['shoes']);
    expect(ids(filterItems(all, { ...DEFAULT_FILTERS, query: 'acme' }))).toEqual(['tee']);
  });

  it('does not search notes or weather tags', () => {
    const noted = item({ id: 'noted', notes: 'findme', weatherTags: ['waterproof'] });
    expect(filterItems([noted], { ...DEFAULT_FILTERS, query: 'findme' })).toEqual([]);
    expect(filterItems([noted], { ...DEFAULT_FILTERS, query: 'waterproof' })).toEqual([]);
  });

  it('filters by color without regard to case', () => {
    expect(ids(filterItems(all, { ...DEFAULT_FILTERS, color: 'blue' }))).toEqual(['jeans']);
  });

  it('filters by season, treating an item with no season as every season', () => {
    const winter = item({ id: 'winter', seasons: ['winter'] });
    const summer = item({ id: 'summer', seasons: ['summer'] });
    const anytime = item({ id: 'anytime', seasons: [] });
    const result = filterItems([winter, summer, anytime], { ...DEFAULT_FILTERS, season: 'winter' });
    expect(ids(result)).toEqual(['winter', 'anytime']);
  });

  it('filters by formality', () => {
    const formal = item({ id: 'formal', formality: 'formal' });
    const casual = item({ id: 'casual', formality: 'casual' });
    const none = item({ id: 'none' });
    const result = filterItems([formal, casual, none], { ...DEFAULT_FILTERS, formality: 'formal' });
    expect(ids(result)).toEqual(['formal']);
  });

  it('combines filters', () => {
    const result = filterItems(all, { ...DEFAULT_FILTERS, category: 'top', query: 'tee' });
    expect(ids(result)).toEqual(['tee']);
  });
});

describe('Damaged and retired are distinct', () => {
  const active = item({ id: 'active' });
  const laundry = item({ id: 'laundry', status: 'in_laundry' });
  const damaged = item({ id: 'damaged', status: 'damaged' });
  const retired = item({ id: 'retired', status: 'retired' });
  const all = [active, laundry, damaged, retired];

  it('Mark damaged: it stays in the default list and appears under the damaged filter', () => {
    expect(ids(filterItems(all, DEFAULT_FILTERS))).toContain('damaged');
    expect(ids(filterItems(all, { ...DEFAULT_FILTERS, status: 'damaged' }))).toEqual(['damaged']);
  });

  it('Mark damaged: it is excluded from suggestions', () => {
    expect(isEligibleForSuggestions(damaged)).toBe(false);
  });

  it('Mark retired: it is hidden from the default list and shown under the retired filter', () => {
    expect(ids(filterItems(all, DEFAULT_FILTERS))).not.toContain('retired');
    expect(ids(filterItems(all, { ...DEFAULT_FILTERS, status: 'retired' }))).toEqual(['retired']);
  });

  it('Mark retired: it is excluded from suggestions', () => {
    expect(isEligibleForSuggestions(retired)).toBe(false);
  });

  it('Repair: a damaged item changed back to active is eligible for suggestions again', () => {
    const repaired = { ...damaged, status: 'active' as const };
    expect(isEligibleForSuggestions(repaired)).toBe(true);
    expect(ids(filterItems([repaired], { ...DEFAULT_FILTERS, status: 'damaged' }))).toEqual([]);
  });
});

describe('Edit, retire and delete items', () => {
  it('Change status: an item in laundry is excluded from suggestions until it is active again', () => {
    const tee = item({ status: 'in_laundry' });
    expect(isEligibleForSuggestions(tee)).toBe(false);
    expect(isEligibleForSuggestions({ ...tee, status: 'active' })).toBe(true);
  });
});

describe('distinctColors', () => {
  it('lists each color once, case-insensitively and sorted', () => {
    const items = [
      item({ color: 'white' }),
      item({ color: 'White' }),
      item({ color: 'Blue' }),
      item({ color: 'black' }),
    ];
    expect(distinctColors(items)).toEqual(['black', 'Blue', 'white']);
  });
});

describe('countActiveFilters', () => {
  it('Active filter count: counts none for the default filters', () => {
    expect(countActiveFilters(DEFAULT_FILTERS)).toBe(0);
  });

  it('Active filter count: counts category, color, season, formality and a chosen status', () => {
    expect(countActiveFilters({ ...DEFAULT_FILTERS, category: 'shoes' })).toBe(1);
    expect(countActiveFilters({ ...DEFAULT_FILTERS, category: 'shoes', season: 'summer' })).toBe(2);
    expect(countActiveFilters({ ...DEFAULT_FILTERS, color: 'navy' })).toBe(1);
    expect(countActiveFilters({ ...DEFAULT_FILTERS, formality: 'formal' })).toBe(1);
    expect(countActiveFilters({ ...DEFAULT_FILTERS, status: 'damaged' })).toBe(1);
    expect(
      countActiveFilters({
        query: '',
        category: 'top',
        color: 'navy',
        season: 'winter',
        formality: 'casual',
        status: 'retired',
      }),
    ).toBe(5);
  });

  it('does not count the search text, which is always visible, or the default status', () => {
    expect(countActiveFilters({ ...DEFAULT_FILTERS, query: 'tee' })).toBe(0);
    expect(countActiveFilters({ ...DEFAULT_FILTERS, status: 'default' })).toBe(0);
  });
});
