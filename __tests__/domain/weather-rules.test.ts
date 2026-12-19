import {
  COLD_MAX_C,
  DEFAULT_THRESHOLDS,
  HOT_MIN_C,
  isItemBlockedByWeather,
  isRainy,
  outerwearRule,
  RAIN_MIN_PERCENT,
  rainFit,
  type Weather,
} from '@/domain/weather-rules';

import { basicCloset, idsOf, makeItem, suggest, suggestOk } from '../helpers/engine-fixtures';

const weather = (temperatureC: number, rainProbability = 0): Weather => ({
  temperatureC,
  rainProbability,
});
const jacket = () => makeItem({ id: 'jacket-1', category: 'outerwear', color: 'gray' });
const hasOuterwear = (items: { category: string }[]) =>
  items.some((item) => item.category === 'outerwear');

describe('weather constants', () => {
  it('are the documented defaults', () => {
    expect([COLD_MAX_C, HOT_MIN_C, RAIN_MIN_PERCENT]).toEqual([10, 25, 50]);
    expect(DEFAULT_THRESHOLDS).toEqual({ coldMaxC: 10, hotMinC: 25 });
  });
});

describe('Cold weather rules', () => {
  it('Cold day requires outerwear: at 5 °C every suggested outfit includes outerwear', () => {
    const closet = [
      ...basicCloset(),
      jacket(),
      makeItem({ id: 'jacket-2', category: 'outerwear' }),
    ];

    const { outfits } = suggestOk(closet, { weather: weather(5) });

    expect(outfits.length).toBeGreaterThan(0);
    for (const outfit of outfits) expect(hasOuterwear(outfit.items)).toBe(true);
  });
});

describe('Hot weather rules', () => {
  it('Hot day excludes outerwear: at 30 °C no suggested outfit includes outerwear', () => {
    const { outfits } = suggestOk([...basicCloset(), jacket()], { weather: weather(30) });

    expect(outfits.length).toBeGreaterThan(0);
    for (const outfit of outfits) expect(hasOuterwear(outfit.items)).toBe(false);
  });

  it('Hot day excludes warm items: at 30 °C no suggested outfit includes an item with the warm tag', () => {
    const closet = [
      ...basicCloset(),
      makeItem({ id: 'top-warm', category: 'top', weatherTags: ['warm'] }),
    ];

    const { outfits } = suggestOk(closet, { weather: weather(30) });

    for (const outfit of outfits) expect(idsOf(outfit.items)).not.toContain('top-warm');
  });

  it('a free-form "warm" tag is not the warm weather tag', () => {
    const closet = [
      ...basicCloset(),
      makeItem({ id: 'top-text', category: 'top', tags: ['warm'] }),
    ];

    const { outfits } = suggestOk(closet, { weather: weather(30) });

    expect(outfits.flatMap((outfit) => idsOf(outfit.items))).toContain('top-text');
  });
});

describe('Rain rules', () => {
  const rainyCloset = () => [
    makeItem({ id: 'top-1', category: 'top' }),
    makeItem({ id: 'bottom-1', category: 'bottom' }),
    makeItem({ id: 'shoes-dry', category: 'shoes' }),
    makeItem({ id: 'shoes-wet', category: 'shoes', weatherTags: ['waterproof'] }),
  ];

  it('Rain prefers waterproof: at 70% rain, of equally scored outfits the waterproof one ranks higher', () => {
    // "shoes-dry" sorts before "shoes-wet", so only the rain preference can put the wet pair first.
    const { outfits } = suggestOk(rainyCloset(), { weather: weather(15, 70) });

    expect(idsOf(outfits[0].items)).toContain('shoes-wet');
    expect(outfits[0].breakdown.weather).toBe(1);
    expect(outfits[1].breakdown.weather).toBe(0);
  });

  it('Rain excludes suede: at 70% rain no suggested outfit includes a suede item', () => {
    const closet = [
      ...basicCloset(),
      makeItem({ id: 'shoes-suede', category: 'shoes', weatherTags: ['suede'] }),
    ];

    const { outfits } = suggestOk(closet, { weather: weather(15, 70) });

    for (const outfit of outfits) expect(idsOf(outfit.items)).not.toContain('shoes-suede');
  });

  it('Dry weather ignores rain rules: at 20% rain suede is eligible and waterproof gets no preference', () => {
    const closet = [
      makeItem({ id: 'top-1', category: 'top' }),
      makeItem({ id: 'bottom-1', category: 'bottom' }),
      makeItem({ id: 'shoes-a', category: 'shoes', weatherTags: ['suede'] }),
      makeItem({ id: 'shoes-b', category: 'shoes', weatherTags: ['waterproof'] }),
    ];

    const { outfits } = suggestOk(closet, { weather: weather(15, 20) });

    const shoes = outfits.map(
      (outfit) => outfit.items.find((item) => item.category === 'shoes')?.id,
    );
    expect(shoes).toContain('shoes-a'); // suede is allowed
    expect(outfits.every((outfit) => outfit.breakdown.weather === 0)).toBe(true); // no preference
    expect(shoes[0]).toBe('shoes-a'); // equal scores, so id order decides
  });

  it('rain starts at exactly the rain threshold', () => {
    expect(isRainy(weather(15, RAIN_MIN_PERCENT - 1))).toBe(false);
    expect(isRainy(weather(15, RAIN_MIN_PERCENT))).toBe(true);
    expect(isRainy(null)).toBe(false);
  });

  it('a free-form "suede" or "waterproof" tag does not count', () => {
    const closet = [
      makeItem({ id: 'top-1', category: 'top' }),
      makeItem({ id: 'bottom-1', category: 'bottom' }),
      makeItem({ id: 'shoes-text-suede', category: 'shoes', tags: ['suede'] }),
    ];

    const { outfits } = suggestOk(closet, { weather: weather(15, 90) });

    expect(idsOf(outfits[0].items)).toContain('shoes-text-suede');
    expect(rainFit({ weatherTags: [] }, weather(15, 90))).toBe(0);
  });
});

describe('Missing weather', () => {
  it('No weather data: outfits are suggested without weather rules and weather is reported as not used', () => {
    const closet = [
      ...basicCloset(),
      jacket(),
      makeItem({ id: 'shoes-suede', category: 'shoes', weatherTags: ['suede'] }),
      makeItem({ id: 'top-warm', category: 'top', weatherTags: ['warm'] }),
    ];

    const result = suggestOk(closet, { weather: null });

    expect(result.weatherUsed).toBe(false);
    const used = result.outfits.flatMap((outfit) => idsOf(outfit.items));
    expect(used).toContain('shoes-suede'); // no rain rule
    expect(used).toContain('top-warm'); // no hot rule
    expect(result.outfits.some((outfit) => !hasOuterwear(outfit.items))).toBe(true); // outerwear not required
  });

  it('with weather, the result says weather was used', () => {
    expect(suggestOk(basicCloset(), { weather: weather(18) }).weatherUsed).toBe(true);
  });

  it('with no weather, no item is blocked', () => {
    expect(
      isItemBlockedByWeather({ category: 'outerwear', weatherTags: ['suede', 'warm'] }, null),
    ).toBe(false);
    expect(outerwearRule(null)).toBe('optional');
  });
});

describe('Optional outerwear in mild weather', () => {
  const closet = () => [...basicCloset(), jacket()];

  it('Mild day: at 18 °C suggestions may include outerwear and may omit it', () => {
    const { outfits } = suggestOk(closet(), { weather: weather(18) });

    expect(outfits.some((outfit) => hasOuterwear(outfit.items))).toBe(true);
    expect(outfits.some((outfit) => !hasOuterwear(outfit.items))).toBe(true);
  });

  it('Mild day: no outfit is invalid for lacking outerwear, and neither choice is penalized', () => {
    const { outfits } = suggestOk(closet(), { weather: weather(18) });

    const withJacket = outfits.find((outfit) => hasOuterwear(outfit.items));
    const without = outfits.find((outfit) => !hasOuterwear(outfit.items));
    expect(withJacket?.score).toBe(without?.score);
    // Equal scores, so the id order decides, not the weather.
    expect(suggestOk([...basicCloset()], { weather: weather(18) }).outfits).toHaveLength(1);
  });

  it('Mild day: a closet with no outerwear still gets outfits', () => {
    expect(suggest(basicCloset(), { weather: weather(18) }).kind).toBe('ok');
  });

  it('Boundary values: at exactly the cold threshold the cold rule applies', () => {
    const { outfits } = suggestOk(closet(), { weather: weather(COLD_MAX_C) });
    for (const outfit of outfits) expect(hasOuterwear(outfit.items)).toBe(true);
    expect(outerwearRule(weather(COLD_MAX_C))).toBe('required');
  });

  it('Boundary values: at exactly the hot threshold the hot rule applies', () => {
    const { outfits } = suggestOk(closet(), { weather: weather(HOT_MIN_C) });
    for (const outfit of outfits) expect(hasOuterwear(outfit.items)).toBe(false);
    expect(outerwearRule(weather(HOT_MIN_C))).toBe('forbidden');
  });

  it('Boundary values: just inside the boundaries outerwear is optional', () => {
    expect(outerwearRule(weather(COLD_MAX_C + 0.1))).toBe('optional');
    expect(outerwearRule(weather(HOT_MIN_C - 0.1))).toBe('optional');
  });

  it('Boundary values: custom thresholds move the boundaries', () => {
    const thresholds = { coldMaxC: 15, hotMinC: 20 };
    expect(outerwearRule(weather(15), thresholds)).toBe('required');
    expect(outerwearRule(weather(17), thresholds)).toBe('optional');
    expect(outerwearRule(weather(20), thresholds)).toBe('forbidden');
  });
});
