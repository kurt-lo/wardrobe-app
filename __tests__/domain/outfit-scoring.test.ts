import { outfitKey, SCORE_WEIGHTS } from '@/domain/outfit-engine';

import { basicCloset, idsOf, makeItem, NOW, suggest, suggestOk } from '../helpers/engine-fixtures';

/** Enough variety that scores, ties and rain preferences all come into play. Built once, so every run sees identical items. */
const CLOSET = (() => [
  makeItem({ id: 't1', category: 'top', color: 'red', formality: 'casual' }),
  makeItem({ id: 't2', category: 'top', color: 'white', formality: 'smart_casual' }),
  makeItem({ id: 't3', category: 'top', color: 'green' }),
  makeItem({ id: 'b1', category: 'bottom', color: 'black' }),
  makeItem({ id: 'b2', category: 'bottom', color: 'blue', formality: 'smart_casual' }),
  makeItem({ id: 's1', category: 'shoes', color: 'brown' }),
  makeItem({ id: 's2', category: 'shoes', color: 'white', weatherTags: ['waterproof'] }),
  makeItem({ id: 'o1', category: 'outerwear', color: 'navy' }),
  makeItem({ id: 'a1', category: 'accessory', color: 'gray' }),
])();

const run = (overrides = {}) =>
  suggestOk(CLOSET, {
    weather: { temperatureC: 18, rainProbability: 60 },
    occasion: 'work',
    season: 'spring',
    ...overrides,
  });

describe('Deterministic scoring', () => {
  it('Same inputs: requesting suggestions twice gives the same outfits in the same order', () => {
    const first = run();
    const second = run();

    expect(second).toEqual(first);
    expect(first.outfits.map((o) => o.key)).toEqual(second.outfits.map((o) => o.key));
    expect(first.outfits.length).toBeGreaterThan(3);
  });

  it('Same inputs: the order does not depend on the order the closet is listed in', () => {
    const forward = run();
    const backward = suggestOk([...CLOSET].reverse(), {
      weather: { temperatureC: 18, rainProbability: 60 },
      occasion: 'work',
      season: 'spring',
    });

    expect(backward.outfits.map((o) => o.key)).toEqual(forward.outfits.map((o) => o.key));
  });

  it('Same inputs: the result does not depend on the real clock, only on the date passed in', () => {
    jest.useFakeTimers().setSystemTime(new Date('2020-01-01T00:00:00Z'));
    const early = run();
    jest.setSystemTime(new Date('2030-12-31T23:59:59Z'));
    const late = run();
    jest.useRealTimers();

    expect(late).toEqual(early);
  });

  it('Same inputs: no randomness is used', () => {
    const random = jest.spyOn(Math, 'random');
    run();
    expect(random).not.toHaveBeenCalled();
    random.mockRestore();
  });

  it('scores are sorted from highest to lowest', () => {
    const scores = run().outfits.map((outfit) => outfit.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it('ties are broken by item identifier, not by input order', () => {
    const closet = [
      makeItem({ id: 'top-b', category: 'top' }),
      makeItem({ id: 'top-a', category: 'top' }),
      makeItem({ id: 'top-c', category: 'top' }),
      makeItem({ id: 'bottom-1', category: 'bottom' }),
      makeItem({ id: 'shoes-1', category: 'shoes' }),
    ];

    const { outfits } = suggestOk(closet);

    expect(new Set(outfits.map((o) => o.score)).size).toBe(1);
    expect(outfits.map((o) => idsOf(o.items)[0])).toEqual(['top-a', 'top-b', 'top-c']);
  });

  it('the score is the fixed-weight sum of its five parts', () => {
    const [best] = run().outfits;
    const { formality, weather, color, recentWear, preference } = best.breakdown;

    expect(best.score).toBe(
      SCORE_WEIGHTS.formality * formality +
        SCORE_WEIGHTS.weather * weather +
        SCORE_WEIGHTS.color * color +
        SCORE_WEIGHTS.recentWear * recentWear +
        SCORE_WEIGHTS.preference * preference,
    );
    expect(Object.values(SCORE_WEIGHTS).every(Number.isInteger)).toBe(true);
  });

  it('recent-wear and preference scores are zero unless provided', () => {
    const { breakdown } = run().outfits[0];
    expect([breakdown.recentWear, breakdown.preference]).toEqual([0, 0]);
  });

  it('adds provided recent-wear and preference scores, using the injected date', () => {
    const seen: Date[] = [];
    const result = suggestOk(basicCloset(), {
      recentWearScore: (_, now) => (seen.push(now), -2),
      preferenceScore: (items, now) => (seen.push(now), items.length),
    });

    const [outfit] = result.outfits;
    expect(outfit.breakdown).toMatchObject({ recentWear: -2, preference: 3 });
    expect(outfit.score).toBe(SCORE_WEIGHTS.recentWear * -2 + SCORE_WEIGHTS.preference * 3);
    expect(seen.every((date) => date === NOW)).toBe(true);
  });

  it('a preference score can reorder outfits', () => {
    const closet = [
      makeItem({ id: 'top-a', category: 'top' }),
      makeItem({ id: 'top-b', category: 'top' }),
      makeItem({ id: 'bottom-1', category: 'bottom' }),
      makeItem({ id: 'shoes-1', category: 'shoes' }),
    ];

    const { outfits } = suggestOk(closet, {
      preferenceScore: (items) => (items.some((item) => item.id === 'top-b') ? 5 : 0),
    });

    expect(idsOf(outfits[0].items)[0]).toBe('top-b');
  });
});

describe('Reject and regenerate', () => {
  it('Reject and regenerate: after rejecting the top outfit the next result is the next-highest scoring outfit', () => {
    const first = run();
    const [top, second] = first.outfits;

    const regenerated = run({ rejected: new Set([top.key]) });

    expect(regenerated.outfits[0].key).toBe(second.key);
    expect(regenerated.outfits.map((o) => o.key)).not.toContain(top.key);
    // Everything after the rejected outfit keeps its order; a further outfit may now fit the limit.
    expect(regenerated.outfits.map((o) => o.key).slice(0, first.outfits.length - 1)).toEqual(
      first.outfits.slice(1).map((o) => o.key),
    );
  });

  it('rejecting several outfits skips each of them', () => {
    const [a, b, c] = run().outfits;
    const next = run({ rejected: new Set([a.key, b.key]) });
    expect(next.outfits[0].key).toBe(c.key);
  });

  it('rejecting an outfit that includes accessories is remembered by its full key', () => {
    const closet = [...basicCloset(), makeItem({ id: 'acc-1', category: 'accessory' })];
    const [withAccessory] = suggestOk(closet).outfits;
    expect(idsOf(withAccessory.items)).toContain('acc-1');

    expect(suggest(closet, { rejected: new Set([withAccessory.key]) })).toMatchObject({
      kind: 'no_valid_outfit',
      reason: 'all_rejected',
    });
  });

  it('builds an outfit key from the sorted item ids', () => {
    expect(outfitKey([{ id: 'b' }, { id: 'a' }, { id: 'c' }])).toBe('a|b|c');
  });

  it('limits how many outfits are returned', () => {
    expect(run({ limit: 2 }).outfits).toHaveLength(2);
  });
});
