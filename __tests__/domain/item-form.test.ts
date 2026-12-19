import {
  EMPTY_ITEM_FORM,
  itemToFormValues,
  parseTags,
  toggleInList,
  validateItemForm,
  type ItemFormValues,
} from '@/domain/item-form';
import type { Item } from '@/domain/closet-types';

const REQUIRED: ItemFormValues = {
  ...EMPTY_ITEM_FORM,
  name: 'White tee',
  category: 'top',
  color: 'white',
};

describe('Item attributes', () => {
  it('Save with required fields: a name, category and color is valid', () => {
    const result = validateItemForm(REQUIRED);
    expect(result).toMatchObject({
      valid: true,
      input: { name: 'White tee', category: 'top', color: 'white', status: 'active' },
    });
  });

  it.each([
    ['name', { name: '' }],
    ['name', { name: '   ' }],
    ['category', { category: null }],
    ['color', { color: '' }],
  ] as const)('Missing required field: %s is identified', (field, patch) => {
    const result = validateItemForm({ ...REQUIRED, ...patch });
    expect(result).toEqual({ valid: false, missing: [field] });
  });

  it('Missing required field: every missing field is listed', () => {
    expect(validateItemForm(EMPTY_ITEM_FORM)).toEqual({
      valid: false,
      missing: ['name', 'category', 'color'],
    });
  });

  it('Optional fields blank: season, tags, brand, size, formality, notes and photo are empty', () => {
    const result = validateItemForm({ ...REQUIRED, brand: '  ', size: '', notes: '' });
    expect(result).toMatchObject({
      valid: true,
      input: {
        seasons: [],
        tags: [],
        weatherTags: [],
        brand: null,
        size: null,
        formality: null,
        notes: null,
        photoPath: null,
        thumbnailPath: null,
      },
    });
  });

  it('keeps every optional field that is filled in', () => {
    const result = validateItemForm({
      ...REQUIRED,
      seasons: ['winter'],
      tagsText: 'cozy, wool',
      weatherTags: ['warm'],
      brand: ' Acme ',
      size: 'M',
      formality: 'casual',
      status: 'in_laundry',
      notes: 'gift',
      photoPath: 'p',
      thumbnailPath: 't',
    });
    expect(result).toMatchObject({
      valid: true,
      input: {
        seasons: ['winter'],
        tags: ['cozy', 'wool'],
        weatherTags: ['warm'],
        brand: 'Acme',
        size: 'M',
        formality: 'casual',
        status: 'in_laundry',
        notes: 'gift',
        photoPath: 'p',
        thumbnailPath: 't',
      },
    });
  });
});

describe('Weather tags', () => {
  it('Set weather tag: selecting waterproof puts it on the item', () => {
    const weatherTags = toggleInList([], 'waterproof' as const);
    const result = validateItemForm({ ...REQUIRED, weatherTags });
    expect(result).toMatchObject({ valid: true, input: { weatherTags: ['waterproof'] } });
  });

  it('Set weather tag: selecting it again removes it', () => {
    expect(toggleInList(['waterproof', 'warm'] as const, 'waterproof' as const)).toEqual(['warm']);
  });

  it('Free text does not count: a free-form tag "Waterproof jacket" is not the waterproof weather tag', () => {
    const result = validateItemForm({ ...REQUIRED, tagsText: 'Waterproof jacket' });
    expect(result).toMatchObject({
      valid: true,
      input: { tags: ['Waterproof jacket'], weatherTags: [] },
    });
  });

  it('Free text does not count: even the exact word "waterproof" typed as a tag stays a free tag', () => {
    const result = validateItemForm({ ...REQUIRED, tagsText: 'waterproof' });
    expect(result).toMatchObject({ valid: true, input: { tags: ['waterproof'], weatherTags: [] } });
  });
});

describe('parseTags', () => {
  it('trims, drops empties and removes case-insensitive duplicates', () => {
    expect(parseTags(' a, B ,, b,A , c ')).toEqual(['a', 'B', 'c']);
  });

  it('returns nothing for blank text', () => {
    expect(parseTags('')).toEqual([]);
  });
});

describe('itemToFormValues', () => {
  const item: Item = {
    id: '1',
    userId: 'u',
    name: 'Tee',
    category: 'top',
    color: 'white',
    seasons: ['summer'],
    tags: ['a', 'b'],
    weatherTags: ['warm'],
    brand: null,
    size: 'M',
    formality: 'casual',
    status: 'damaged',
    notes: null,
    photoPath: 'p',
    thumbnailPath: 't',
    lastWornOn: null,
    createdAt: 'c',
    updatedAt: 'u',
  };

  it('turns a stored item into editable form values', () => {
    expect(itemToFormValues(item)).toEqual({
      name: 'Tee',
      category: 'top',
      color: 'white',
      seasons: ['summer'],
      tagsText: 'a, b',
      weatherTags: ['warm'],
      brand: '',
      size: 'M',
      formality: 'casual',
      status: 'damaged',
      notes: '',
      photoPath: 'p',
      thumbnailPath: 't',
    });
  });

  it('round-trips through validation unchanged', () => {
    const result = validateItemForm(itemToFormValues(item));
    expect(result).toMatchObject({
      valid: true,
      input: { name: 'Tee', tags: ['a', 'b'], brand: null, notes: null, size: 'M' },
    });
  });
});
