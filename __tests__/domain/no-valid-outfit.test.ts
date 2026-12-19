import { basicCloset, makeItem, suggest } from '../helpers/engine-fixtures';

describe('No valid outfit', () => {
  it('No shoes: the message states that no shoes are available', () => {
    const closet = basicCloset().filter((item) => item.category !== 'shoes');

    expect(suggest(closet)).toEqual({
      kind: 'no_valid_outfit',
      missing: 'shoes',
      reason: 'missing',
      message: 'No shoes are available.',
    });
  });

  it('Cold day without outerwear: at 5 °C with no outerwear the message names outerwear', () => {
    const result = suggest(basicCloset(), { weather: { temperatureC: 5, rainProbability: 0 } });

    expect(result).toEqual({
      kind: 'no_valid_outfit',
      missing: 'outerwear',
      reason: 'missing',
      message: 'No outerwear is available.',
    });
  });

  it('Cold day without outerwear: it does not apply when it is not cold', () => {
    expect(suggest(basicCloset(), { weather: { temperatureC: 15, rainProbability: 0 } }).kind).toBe(
      'ok',
    );
  });

  it('names a missing top when there are bottoms but no tops and no dress', () => {
    const closet = basicCloset().filter((item) => item.category !== 'top');
    expect(suggest(closet)).toMatchObject({ missing: 'top', message: 'No tops are available.' });
  });

  it('names a missing bottom when there are tops but no bottoms and no dress', () => {
    const closet = basicCloset().filter((item) => item.category !== 'bottom');
    expect(suggest(closet)).toMatchObject({
      missing: 'bottom',
      message: 'No bottoms are available.',
    });
  });

  it('a dress makes tops and bottoms unnecessary', () => {
    const closet = [
      makeItem({ id: 'dress-1', category: 'dress' }),
      makeItem({ id: 'shoes-1', category: 'shoes' }),
    ];
    expect(suggest(closet).kind).toBe('ok');
  });

  it('an empty closet reports the first thing it needs', () => {
    expect(suggest([])).toMatchObject({
      kind: 'no_valid_outfit',
      missing: 'top',
      reason: 'missing',
    });
  });

  it('items that are not active do not count as available', () => {
    const closet = basicCloset().map((item) =>
      item.category === 'shoes' ? { ...item, status: 'in_laundry' as const } : item,
    );
    expect(suggest(closet)).toMatchObject({ missing: 'shoes', reason: 'missing' });
  });

  it('names a category blocked by the weather, not just missing', () => {
    const closet = [
      ...basicCloset().filter((item) => item.category !== 'shoes'),
      makeItem({ id: 'shoes-suede', category: 'shoes', weatherTags: ['suede'] }),
    ];

    expect(suggest(closet, { weather: { temperatureC: 15, rainProbability: 80 } })).toEqual({
      kind: 'no_valid_outfit',
      missing: 'shoes',
      reason: 'blocked_by_weather',
      message: 'No shoes are available for the current weather.',
    });
  });

  it('names a category blocked by the season', () => {
    const closet = basicCloset().map((item) =>
      item.category === 'shoes' ? { ...item, seasons: ['winter' as const] } : item,
    );
    expect(suggest(closet, { season: 'summer' })).toMatchObject({
      missing: 'shoes',
      reason: 'blocked_by_season',
      message: 'No shoes are available for this season.',
    });
  });

  it('names a category blocked by the occasion', () => {
    const closet = basicCloset().map((item) => ({
      ...item,
      formality: item.category === 'shoes' ? ('workout' as const) : ('formal' as const),
    }));

    expect(suggest(closet, { occasion: 'formal' })).toMatchObject({
      missing: 'shoes',
      reason: 'blocked_by_occasion',
      message: 'No shoes are available for this occasion.',
    });
  });

  it('says so when every category exists but none of the items go together', () => {
    const closet = [
      makeItem({ id: 'top-1', category: 'top', color: 'red' }),
      makeItem({ id: 'bottom-1', category: 'bottom', color: 'blue' }),
      makeItem({ id: 'shoes-1', category: 'shoes', color: 'yellow' }),
    ];
    expect(suggest(closet)).toMatchObject({
      kind: 'no_valid_outfit',
      missing: null,
      reason: 'no_compatible_combination',
    });
  });

  it('names a hot-day outerwear block: only outerwear exists for a slot that is forbidden', () => {
    const closet = [...basicCloset(), makeItem({ id: 'jacket-1', category: 'outerwear' })];
    // Hot day: outerwear is excluded, but the outfit does not need it, so a valid outfit remains.
    expect(suggest(closet, { weather: { temperatureC: 31, rainProbability: 0 } }).kind).toBe('ok');
  });
});
