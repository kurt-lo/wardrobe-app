import type { Category, Formality, Item, ItemStatus, Season, WeatherTag } from './closet-types';

/** What the item form edits. Free-form `tagsText` and the fixed `weatherTags` are kept apart. */
export interface ItemFormValues {
  name: string;
  category: Category | null;
  color: string;
  seasons: Season[];
  tagsText: string;
  weatherTags: WeatherTag[];
  brand: string;
  size: string;
  formality: Formality | null;
  status: ItemStatus;
  notes: string;
  photoPath: string | null;
  thumbnailPath: string | null;
}

export const EMPTY_ITEM_FORM: ItemFormValues = {
  name: '',
  category: null,
  color: '',
  seasons: [],
  tagsText: '',
  weatherTags: [],
  brand: '',
  size: '',
  formality: null,
  status: 'active',
  notes: '',
  photoPath: null,
  thumbnailPath: null,
};

export type RequiredField = 'name' | 'category' | 'color';

/** The fields `validateItemForm` produces, ready for the item repository. */
export interface ValidItemInput {
  name: string;
  category: Category;
  color: string;
  seasons: Season[];
  tags: string[];
  weatherTags: WeatherTag[];
  brand: string | null;
  size: string | null;
  formality: Formality | null;
  status: ItemStatus;
  notes: string | null;
  photoPath: string | null;
  thumbnailPath: string | null;
}

export type ItemFormResult =
  { valid: true; input: ValidItemInput } | { valid: false; missing: RequiredField[] };

/** Comma-separated free text into trimmed, de-duplicated (case-insensitive) tags. */
export function parseTags(text: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of text.split(',')) {
    const tag = part.trim();
    const key = tag.toLowerCase();
    if (tag === '' || seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  return tags;
}

const blankToNull = (text: string): string | null => (text.trim() === '' ? null : text.trim());

/**
 * Name, category and color are required. Weather tags only ever come from `weatherTags`, so a
 * free-form tag such as "Waterproof jacket" never sets the waterproof weather tag.
 */
export function validateItemForm(values: ItemFormValues): ItemFormResult {
  const missing: RequiredField[] = [];
  if (values.name.trim() === '') missing.push('name');
  if (values.category === null) missing.push('category');
  if (values.color.trim() === '') missing.push('color');
  if (missing.length > 0 || values.category === null) return { valid: false, missing };

  return {
    valid: true,
    input: {
      name: values.name.trim(),
      category: values.category,
      color: values.color.trim(),
      seasons: values.seasons,
      tags: parseTags(values.tagsText),
      weatherTags: values.weatherTags,
      brand: blankToNull(values.brand),
      size: blankToNull(values.size),
      formality: values.formality,
      status: values.status,
      notes: blankToNull(values.notes),
      photoPath: values.photoPath,
      thumbnailPath: values.thumbnailPath,
    },
  };
}

export function toggleInList<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];
}

export function itemToFormValues(item: Item): ItemFormValues {
  return {
    name: item.name,
    category: item.category,
    color: item.color,
    seasons: item.seasons,
    tagsText: item.tags.join(', '),
    weatherTags: item.weatherTags,
    brand: item.brand ?? '',
    size: item.size ?? '',
    formality: item.formality,
    status: item.status,
    notes: item.notes ?? '',
    photoPath: item.photoPath,
    thumbnailPath: item.thumbnailPath,
  };
}
