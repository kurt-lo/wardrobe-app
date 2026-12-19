import {
  DEFAULT_RECENT_WEAR_DAYS,
  daysSinceWorn,
  isRecentlyWorn,
  MAX_RECENT_WEAR_DAYS,
  recentWearPenalty,
  validateRecentWearDays,
} from '@/domain/recent-wear';
import { SCORE_WEIGHTS } from '@/domain/outfit-engine';

import { basicCloset, idsOf, makeItem, suggest, suggestOk } from '../helpers/engine-fixtures';

/** Local noon on 2026-06-15, so the local date is the same in every time zone. */
const TODAY = new Date(2026, 5, 15, 12, 0, 0);
const worn = (lastWornOn: string | null) => ({ lastWornOn });

describe('recent wear helpers', () => {
  it('defaults to a 3 day window', () => {
    expect(DEFAULT_RECENT_WEAR_DAYS).toBe(3);
  });

  it('counts the days since an item was worn', () => {
    expect(daysSinceWorn(worn('2026-06-14'), TODAY)).toBe(1);
    expect(daysSinceWorn(worn('2026-06-15'), TODAY)).toBe(0);
    expect(daysSinceWorn(worn(null), TODAY)).toBeNull();
    expect(daysSinceWorn(worn('2026-06-20'), TODAY)).toBeNull(); // a date in the future
  });

  it('treats today and up to the window as recent', () => {
    expect(isRecentlyWorn(worn('2026-06-15'), TODAY, 3)).toBe(true);
    expect(isRecentlyWorn(worn('2026-06-12'), TODAY, 3)).toBe(true); // exactly 3 days ago
    expect(isRecentlyWorn(worn('2026-06-11'), TODAY, 3)).toBe(false);
    expect(isRecentlyWorn(worn(null), TODAY, 3)).toBe(false);
  });

  it('holds an item back more the more recently it was worn', () => {
    const penalties = ['2026-06-15', '2026-06-14', '2026-06-13', '2026-06-12', '2026-06-11'].map(
      (date) => recentWearPenalty(worn(date), TODAY, 3),
    );
    expect(penalties).toEqual([4, 3, 2, 1, 0]);
  });

  it('a window of 0 means only items worn today', () => {
    expect(isRecentlyWorn(worn('2026-06-15'), TODAY, 0)).toBe(true);
    expect(isRecentlyWorn(worn('2026-06-14'), TODAY, 0)).toBe(false);
  });

  it('validates the configurable window as whole days from 0 to 30', () => {
    expect(validateRecentWearDays(3)).toEqual({ valid: true, windowDays: 3 });
    expect(validateRecentWearDays(0).valid).toBe(true);
    expect(validateRecentWearDays(MAX_RECENT_WEAR_DAYS).valid).toBe(true);
    for (const bad of [-1, 31, 2.5, Number.NaN]) {
      expect(validateRecentWearDays(bad).valid).toBe(false);
    }
  });
});

describe('Recent wear lowers priority', () => {
  const closetWith = (...tops: ReturnType<typeof makeItem>[]) => [
    ...tops,
    makeItem({ id: 'bottom-1', category: 'bottom' }),
    makeItem({ id: 'shoes-1', category: 'shoes' }),
  ];
  const withRecentWear = { now: TODAY, recentWear: { windowDays: 3 } };

  it('Alternatives exist: an item worn yesterday is not used when other eligible items fill the slot', () => {
    const closet = closetWith(
      makeItem({ id: 'top-worn', category: 'top', lastWornOn: '2026-06-14' }),
      makeItem({ id: 'top-fresh', category: 'top' }),
    );

    const { outfits } = suggestOk(closet, withRecentWear);

    expect(outfits.flatMap((outfit) => idsOf(outfit.items))).not.toContain('top-worn');
    expect(idsOf(outfits[0].items)).toContain('top-fresh');
  });

  it('No alternatives: a recently worn item that is the only one for a required slot is still used and the outfit is marked', () => {
    const closet = closetWith(
      makeItem({ id: 'top-worn', category: 'top', lastWornOn: '2026-06-14' }),
    );

    const { outfits } = suggestOk(closet, withRecentWear);

    expect(idsOf(outfits[0].items)).toContain('top-worn');
    expect(outfits[0].includesRecentlyWorn).toBe(true);
  });

  it('an outfit with nothing worn recently is not marked', () => {
    const { outfits } = suggestOk(basicCloset(), withRecentWear);
    expect(outfits[0].includesRecentlyWorn).toBe(false);
    expect(outfits[0].breakdown.recentWear).toBe(0);
  });

  it('Recent wear lowers priority: when every candidate is recent, the one worn longest ago ranks first', () => {
    const closet = closetWith(
      makeItem({ id: 'top-today', category: 'top', lastWornOn: '2026-06-15' }),
      makeItem({ id: 'top-old', category: 'top', lastWornOn: '2026-06-13' }),
    );

    const { outfits } = suggestOk(closet, withRecentWear);

    expect(idsOf(outfits[0].items)).toContain('top-old');
    expect(outfits[0].breakdown.recentWear).toBe(-2);
    expect(outfits[1].breakdown.recentWear).toBe(-4);
    expect(outfits[0].score - outfits[1].score).toBe(SCORE_WEIGHTS.recentWear * 2);
  });

  it('the window is configurable: a longer window holds back an item worn five days ago', () => {
    const closet = closetWith(
      makeItem({ id: 'top-worn', category: 'top', lastWornOn: '2026-06-10' }),
      makeItem({ id: 'top-fresh', category: 'top' }),
    );

    const short = suggestOk(closet, { now: TODAY, recentWear: { windowDays: 3 } });
    const long = suggestOk(closet, { now: TODAY, recentWear: { windowDays: 7 } });

    expect(short.outfits.flatMap((o) => idsOf(o.items))).toContain('top-worn');
    expect(long.outfits.flatMap((o) => idsOf(o.items))).not.toContain('top-worn');
  });

  it('a window of 0 holds back only items worn today', () => {
    const closet = closetWith(
      makeItem({ id: 'top-today', category: 'top', lastWornOn: '2026-06-15' }),
      makeItem({ id: 'top-yesterday', category: 'top', lastWornOn: '2026-06-14' }),
    );

    const { outfits } = suggestOk(closet, { now: TODAY, recentWear: { windowDays: 0 } });

    expect(outfits.flatMap((o) => idsOf(o.items))).toEqual(
      expect.arrayContaining(['top-yesterday']),
    );
    expect(outfits.flatMap((o) => idsOf(o.items))).not.toContain('top-today');
  });

  it('ignores wear history when recent-wear handling is not given', () => {
    const closet = closetWith(
      makeItem({ id: 'top-worn', category: 'top', lastWornOn: '2026-06-15' }),
    );
    const { outfits } = suggestOk(closet, { now: TODAY });
    expect(outfits[0].includesRecentlyWorn).toBe(false);
  });

  it('applies to accessories too: a fresh accessory is chosen over a recently worn one', () => {
    const closet = [
      ...basicCloset(),
      makeItem({ id: 'acc-1', category: 'accessory', lastWornOn: '2026-06-14' }),
      makeItem({ id: 'acc-2', category: 'accessory' }),
    ];

    const { outfits } = suggestOk(closet, withRecentWear);

    expect(idsOf(outfits[0].items)).toContain('acc-2');
    expect(idsOf(outfits[0].items)).not.toContain('acc-1');
  });

  describe('an outfit identical to one worn within the window', () => {
    const closet = () => [
      makeItem({ id: 'top-a', category: 'top' }),
      makeItem({ id: 'top-b', category: 'top' }),
      makeItem({ id: 'bottom-1', category: 'bottom' }),
      makeItem({ id: 'shoes-1', category: 'shoes' }),
    ];
    const wornKeys = new Set(['bottom-1|shoes-1|top-a']);

    it('is treated the same way: left out when another outfit exists', () => {
      const { outfits } = suggestOk(closet(), {
        now: TODAY,
        recentWear: { windowDays: 3, wornOutfitKeys: wornKeys },
      });

      expect(outfits.map((outfit) => outfit.key)).toEqual(['bottom-1|shoes-1|top-b']);
    });

    it('is treated the same way: still suggested, and marked, when it is the only outfit', () => {
      const only = closet().filter((item) => item.id !== 'top-b');

      const { outfits } = suggestOk(only, {
        now: TODAY,
        recentWear: { windowDays: 3, wornOutfitKeys: wornKeys },
      });

      expect(outfits).toHaveLength(1);
      expect(outfits[0].key).toBe('bottom-1|shoes-1|top-a');
      expect(outfits[0].includesRecentlyWorn).toBe(true);
    });
  });

  it('still reports no valid outfit when nothing can be made at all', () => {
    expect(suggest([], withRecentWear)).toMatchObject({ kind: 'no_valid_outfit' });
  });
});
