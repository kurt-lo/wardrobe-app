import {
  areColorsCompatible,
  assessColors,
  hueOf,
  isNeutralColor,
  NEUTRAL_COLORS,
  normalizeColor,
} from '@/domain/color-rules';

import { idsOf, makeItem, suggest, suggestOk } from '../helpers/engine-fixtures';

const outfitWith = (top: string, bottom: string, shoes = 'black') => [
  makeItem({ id: 'top-1', category: 'top', color: top }),
  makeItem({ id: 'bottom-1', category: 'bottom', color: bottom }),
  makeItem({ id: 'shoes-1', category: 'shoes', color: shoes }),
];

describe('Color compatibility', () => {
  it('classifies black, white, gray, beige, navy and brown as neutral', () => {
    expect([...NEUTRAL_COLORS]).toEqual(['black', 'white', 'gray', 'beige', 'navy', 'brown']);
    for (const color of NEUTRAL_COLORS) expect(isNeutralColor(color)).toBe(true);
    expect(isNeutralColor('red')).toBe(false);
  });

  it('ignores case, spaces and the spelling "grey"', () => {
    expect(normalizeColor('  Grey ')).toBe('gray');
    expect(isNeutralColor('GREY')).toBe(true);
    expect(hueOf('RED')).toBe(0);
  });

  it('Neutral with bright: a black bottom with a red top gets no color penalty', () => {
    const [outfit] = suggestOk(outfitWith('red', 'black')).outfits;
    expect(outfit.breakdown.color).toBe(0);
    expect(assessColors(['red', 'black'])).toEqual({ valid: true, incompatiblePairs: 0 });
  });

  it('Clashing pair: a red top with a green bottom receives the color penalty', () => {
    const [outfit] = suggestOk(outfitWith('red', 'green')).outfits;
    expect(outfit.breakdown.color).toBe(-1);
    expect(assessColors(['red', 'green'])).toEqual({ valid: true, incompatiblePairs: 1 });
  });

  it('a clash lowers the score against the same outfit without one', () => {
    const closet = [
      makeItem({ id: 'top-red', category: 'top', color: 'red' }),
      makeItem({ id: 'bottom-green', category: 'bottom', color: 'green' }),
      makeItem({ id: 'bottom-black', category: 'bottom', color: 'black' }),
      makeItem({ id: 'shoes-1', category: 'shoes', color: 'black' }),
    ];

    const { outfits } = suggestOk(closet);

    expect(idsOf(outfits[0].items)).toContain('bottom-black');
    expect(outfits[0].score).toBeGreaterThan(outfits[1].score);
  });

  it('the same non-neutral color is compatible with itself', () => {
    expect(areColorsCompatible('red', 'red')).toBe(true);
    expect(areColorsCompatible('Red', 'red')).toBe(true);
  });

  it('analogous colors are compatible', () => {
    expect(areColorsCompatible('red', 'orange')).toBe(true);
    expect(areColorsCompatible('red', 'pink')).toBe(true);
    expect(areColorsCompatible('green', 'teal')).toBe(false); // 60 degrees apart
    expect(areColorsCompatible('blue', 'indigo')).toBe(true);
  });

  it('complementary colors are compatible', () => {
    expect(areColorsCompatible('red', 'cyan')).toBe(true);
    expect(areColorsCompatible('blue', 'orange')).toBe(true);
    expect(areColorsCompatible('yellow', 'indigo')).toBe(true);
    expect(areColorsCompatible('yellow', 'purple')).toBe(false); // 140 degrees, neither close nor opposite
  });

  it('other pairs clash', () => {
    expect(areColorsCompatible('red', 'green')).toBe(false);
    expect(areColorsCompatible('red', 'blue')).toBe(false);
  });

  it('compares across the 0/360 wrap of the color wheel', () => {
    expect(areColorsCompatible('burgundy', 'coral')).toBe(true); // 345 and 15 are 30 apart across 0
    expect(areColorsCompatible('burgundy', 'red')).toBe(true);
    expect(areColorsCompatible('pink', 'orange')).toBe(false); // 330 and 30 are 60 apart
  });

  it('three or more distinct non-neutral colors make the outfit invalid', () => {
    expect(assessColors(['red', 'blue', 'yellow']).valid).toBe(false);
    expect(assessColors(['red', 'blue', 'black']).valid).toBe(true);

    const result = suggest(outfitWith('red', 'blue', 'yellow'));
    expect(result).toMatchObject({ kind: 'no_valid_outfit', reason: 'no_compatible_combination' });
  });

  it('repeats of one color count once toward the limit of two non-neutral colors', () => {
    expect(assessColors(['red', 'RED', 'red', 'green']).valid).toBe(true);
  });

  it('a color the app does not know is never judged a clash', () => {
    expect(hueOf('chartreuse-ish')).toBeNull();
    expect(areColorsCompatible('red', 'chartreuse-ish')).toBe(true);
    expect(assessColors(['red', 'chartreuse-ish'])).toEqual({ valid: true, incompatiblePairs: 0 });
  });
});
