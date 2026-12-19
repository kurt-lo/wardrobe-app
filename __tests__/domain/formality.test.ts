import {
  formalityFit,
  formalityLevel,
  isFormalityConsistent,
  matchesOccasion,
  OCCASION_FORMALITY,
} from '@/domain/formality';

import { idsOf, makeItem, suggest, suggestOk } from '../helpers/engine-fixtures';

describe('Formality matching', () => {
  it('orders formality as workout, casual, smart casual, formal', () => {
    expect(
      ['workout', 'casual', 'smart_casual', 'formal'].map((f) => formalityLevel(f as never)),
    ).toEqual([0, 1, 2, 3]);
  });

  it('items with no formality are treated as casual', () => {
    expect(formalityLevel(null)).toBe(formalityLevel('casual'));
  });

  it('maps each occasion to a formality', () => {
    expect(OCCASION_FORMALITY).toEqual({
      workout: 'workout',
      casual: 'casual',
      work: 'smart_casual',
      formal: 'formal',
    });
  });

  it('Formal occasion: no item in the outfit is casual or workout', () => {
    const closet = [
      makeItem({ id: 'top-formal', category: 'top', formality: 'formal' }),
      makeItem({ id: 'top-casual', category: 'top', formality: 'casual' }),
      makeItem({ id: 'top-none', category: 'top' }),
      makeItem({ id: 'top-workout', category: 'top', formality: 'workout' }),
      makeItem({ id: 'bottom-formal', category: 'bottom', formality: 'formal' }),
      makeItem({ id: 'bottom-smart', category: 'bottom', formality: 'smart_casual' }),
      makeItem({ id: 'bottom-casual', category: 'bottom', formality: 'casual' }),
      makeItem({ id: 'shoes-formal', category: 'shoes', formality: 'formal' }),
      makeItem({ id: 'shoes-workout', category: 'shoes', formality: 'workout' }),
    ];

    const { outfits } = suggestOk(closet, { occasion: 'formal' });

    for (const outfit of outfits) {
      for (const item of outfit.items) {
        expect(['smart_casual', 'formal']).toContain(item.formality);
      }
    }
    expect(outfits.length).toBeGreaterThan(0);
  });

  it('Mixed levels: a formal top with a workout bottom is rejected as invalid', () => {
    const closet = [
      makeItem({ id: 'top-formal', category: 'top', formality: 'formal' }),
      makeItem({ id: 'bottom-workout', category: 'bottom', formality: 'workout' }),
      makeItem({ id: 'shoes-1', category: 'shoes', formality: 'smart_casual' }),
    ];

    const result = suggest(closet);

    expect(result.kind).toBe('no_valid_outfit');
  });

  it('outfit items may differ by one level but not two', () => {
    expect(isFormalityConsistent([{ formality: 'casual' }, { formality: 'smart_casual' }])).toBe(
      true,
    );
    expect(isFormalityConsistent([{ formality: 'casual' }, { formality: 'formal' }])).toBe(false);
    expect(isFormalityConsistent([{ formality: null }, { formality: 'smart_casual' }])).toBe(true);
  });

  it('applies the one-level limit even when no occasion is selected', () => {
    const closet = [
      makeItem({ id: 'top-workout', category: 'top', formality: 'workout' }),
      makeItem({ id: 'bottom-formal', category: 'bottom', formality: 'formal' }),
      makeItem({ id: 'shoes-1', category: 'shoes', formality: 'casual' }),
    ];
    expect(suggest(closet, { occasion: null }).kind).toBe('no_valid_outfit');
  });

  it('a work occasion accepts casual and smart casual items but not workout ones', () => {
    expect(matchesOccasion({ formality: 'smart_casual' }, 'work')).toBe(true);
    expect(matchesOccasion({ formality: 'casual' }, 'work')).toBe(true);
    expect(matchesOccasion({ formality: 'workout' }, 'work')).toBe(false);
    expect(matchesOccasion({ formality: 'workout' }, null)).toBe(true);
  });

  it('a closer formality match ranks an outfit higher', () => {
    const closet = [
      makeItem({ id: 'top-smart', category: 'top', formality: 'smart_casual' }),
      makeItem({ id: 'top-casual', category: 'top', formality: 'casual' }),
      makeItem({ id: 'bottom-1', category: 'bottom', formality: 'casual' }),
      makeItem({ id: 'shoes-1', category: 'shoes', formality: 'casual' }),
    ];

    const { outfits } = suggestOk(closet, { occasion: 'work' });

    expect(idsOf(outfits[0].items)).toContain('top-smart');
    expect(formalityFit({ formality: 'smart_casual' }, 'work')).toBe(2);
    expect(formalityFit({ formality: 'casual' }, 'work')).toBe(1);
    expect(formalityFit({ formality: 'casual' }, null)).toBe(0);
  });
});
