import { EMPTY_ITEM_FORM } from '@/domain/item-form';
import { applySuggestionToForm, sanitizeAnalysis } from '@/domain/photo-analysis';

describe('Photo analysis: sanitizing the answer', () => {
  it('Results editable: keeps category, color, seasons and tags', () => {
    expect(
      sanitizeAnalysis({
        category: 'outerwear',
        color: ' Navy ',
        seasons: ['autumn', 'winter'],
        tags: ['jacket', 'wool'],
        weatherTags: [],
      }),
    ).toEqual({
      category: 'outerwear',
      color: 'navy',
      seasons: ['autumn', 'winter'],
      tags: ['jacket', 'wool'],
      weatherTags: [],
    });
  });

  it('Weather tags suggested: a rain jacket answer with waterproof sets the waterproof tag', () => {
    const suggestion = sanitizeAnalysis({
      category: 'outerwear',
      color: 'yellow',
      weatherTags: ['waterproof'],
    });
    expect(suggestion?.weatherTags).toEqual(['waterproof']);
  });

  it('Only fixed weather tags: other weather terms become free-form tags, never weather tags', () => {
    const suggestion = sanitizeAnalysis({
      category: 'outerwear',
      color: 'green',
      tags: ['parka'],
      weatherTags: ['waterproof', 'water-resistant', 'windproof', 'WARM'],
    });

    expect(suggestion?.weatherTags).toEqual(['waterproof', 'warm']);
    expect(suggestion?.tags).toEqual(['parka', 'water-resistant', 'windproof']);
  });

  it('ignores values outside the fixed sets', () => {
    const suggestion = sanitizeAnalysis({
      category: 'hat',
      color: 'red',
      seasons: ['summer', 'monsoon', 7],
      tags: ['a', '', '   ', 3, 'A'],
    });
    expect(suggestion).toEqual({
      category: null,
      color: 'red',
      seasons: ['summer'],
      tags: ['a'],
      weatherTags: [],
    });
  });

  it('limits how much text and how many tags come back', () => {
    const suggestion = sanitizeAnalysis({
      color: 'x'.repeat(200),
      tags: Array.from({ length: 30 }, (_, index) => `tag${index}`),
    });
    expect(suggestion?.color?.length).toBeLessThanOrEqual(40);
    expect(suggestion?.tags).toHaveLength(8);
  });

  it.each([['text'], [null], [42], [[]]])('gives nothing for %p', (answer) => {
    expect(sanitizeAnalysis(answer)).toBeNull();
  });

  it('gives nothing when no field is usable', () => {
    expect(sanitizeAnalysis({ category: 'hat', color: '', seasons: [], tags: [] })).toBeNull();
  });
});

describe('Photo analysis: filling the form', () => {
  it('Results editable: prefills the fields and leaves the rest alone', () => {
    const values = applySuggestionToForm(
      { ...EMPTY_ITEM_FORM, name: 'My jacket', brand: 'Acme', tagsText: 'favorite' },
      {
        category: 'outerwear',
        color: 'yellow',
        seasons: ['autumn'],
        tags: ['rain', 'Favorite'],
        weatherTags: ['waterproof'],
      },
    );

    expect(values).toMatchObject({
      name: 'My jacket',
      brand: 'Acme',
      category: 'outerwear',
      color: 'yellow',
      seasons: ['autumn'],
      tagsText: 'favorite, rain',
      weatherTags: ['waterproof'],
    });
  });

  it('keeps what the user already entered for fields the analysis could not fill', () => {
    const values = applySuggestionToForm(
      { ...EMPTY_ITEM_FORM, category: 'top', color: 'white', seasons: ['summer'] },
      { category: null, color: null, seasons: [], tags: [], weatherTags: [] },
    );
    expect(values).toMatchObject({ category: 'top', color: 'white', seasons: ['summer'] });
  });
});
