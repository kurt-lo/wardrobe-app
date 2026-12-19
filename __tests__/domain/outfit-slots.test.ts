import {
  FALLBACK_PRUNE_TOP_N,
  MAX_ACCESSORIES,
  PRUNE_TOP_N,
  suggestOutfits,
} from '@/domain/outfit-engine';

import { basicCloset, idsOf, makeItem, NOW, suggest, suggestOk } from '../helpers/engine-fixtures';

describe('Outfit slots', () => {
  it('Standard outfit: with a top, bottom and shoes, an outfit contains one of each', () => {
    const { outfits } = suggestOk(basicCloset());

    expect(outfits).toHaveLength(1);
    expect(idsOf(outfits[0].items)).toEqual(['top-1', 'bottom-1', 'shoes-1']);
  });

  it('Dress outfit: when a dress and shoes are chosen, no top or bottom is added', () => {
    const closet = [
      makeItem({ id: 'dress-1', category: 'dress' }),
      makeItem({ id: 'shoes-1', category: 'shoes' }),
      makeItem({ id: 'top-1', category: 'top' }),
      makeItem({ id: 'bottom-1', category: 'bottom' }),
    ];

    const { outfits } = suggestOk(closet);

    const dressOutfit = outfits.find((outfit) => idsOf(outfit.items).includes('dress-1'));
    expect(idsOf(dressOutfit?.items ?? [])).toEqual(['dress-1', 'shoes-1']);
    // The top and bottom still make their own outfit; a dress is never mixed with them.
    for (const outfit of outfits) {
      const categories = outfit.items.map((item) => item.category);
      expect(
        categories.includes('dress') &&
          (categories.includes('top') || categories.includes('bottom')),
      ).toBe(false);
    }
  });

  it('a valid outfit never has two tops, two bottoms or two pairs of shoes', () => {
    const closet = [
      ...basicCloset(),
      makeItem({ id: 'top-2', category: 'top' }),
      makeItem({ id: 'bottom-2', category: 'bottom' }),
      makeItem({ id: 'shoes-2', category: 'shoes' }),
    ];

    for (const outfit of suggestOk(closet).outfits) {
      const count = (category: string) =>
        outfit.items.filter((i) => i.category === category).length;
      expect([count('top'), count('bottom'), count('shoes')]).toEqual([1, 1, 1]);
    }
  });

  it('accessories are optional: an outfit is complete without them', () => {
    expect(suggestOk(basicCloset()).outfits[0].items).toHaveLength(3);
  });

  it('accessories are added up to two and no more', () => {
    const closet = [
      ...basicCloset(),
      makeItem({ id: 'acc-1', category: 'accessory' }),
      makeItem({ id: 'acc-2', category: 'accessory' }),
      makeItem({ id: 'acc-3', category: 'accessory' }),
    ];

    const [best] = suggestOk(closet).outfits;

    const accessories = best.items.filter((item) => item.category === 'accessory');
    expect(accessories).toHaveLength(MAX_ACCESSORIES);
    expect(idsOf(accessories)).toEqual(['acc-1', 'acc-2']);
  });

  it('accessories never duplicate a type', () => {
    const closet = [
      ...basicCloset(),
      makeItem({ id: 'belt-1', category: 'accessory', tags: ['belt'] }),
      makeItem({ id: 'belt-2', category: 'accessory', tags: ['belt'] }),
      makeItem({ id: 'scarf-1', category: 'accessory', tags: ['scarf'] }),
    ];

    const [best] = suggestOk(closet, { accessoryTypeOf: (item) => item.tags[0] }).outfits;

    expect(idsOf(best.items.filter((item) => item.category === 'accessory'))).toEqual([
      'belt-1',
      'scarf-1',
    ]);
  });

  it('an accessory that would clash is left off rather than ruining the outfit', () => {
    const closet = [
      makeItem({ id: 'top-1', category: 'top', color: 'red' }),
      makeItem({ id: 'bottom-1', category: 'bottom', color: 'black' }),
      makeItem({ id: 'shoes-1', category: 'shoes', color: 'black' }),
      makeItem({ id: 'acc-green', category: 'accessory', color: 'green' }),
    ];

    expect(idsOf(suggestOk(closet).outfits[0].items)).toEqual(['top-1', 'bottom-1', 'shoes-1']);
  });

  it('an accessory too formal or informal for the outfit is left off', () => {
    const closet = [
      ...basicCloset(),
      makeItem({ id: 'acc-1', category: 'accessory', formality: 'formal' }),
    ];
    expect(idsOf(suggestOk(closet).outfits[0].items)).not.toContain('acc-1');
  });

  it('per-slot pruning keeps only the best candidates of a slot', () => {
    const tops = Array.from({ length: PRUNE_TOP_N + 8 }, (_, i) =>
      makeItem({ id: `top-${String(i).padStart(2, '0')}`, category: 'top' }),
    );
    const closet = [
      ...tops,
      makeItem({ id: 'bottom-1', category: 'bottom' }),
      makeItem({ id: 'shoes-1', category: 'shoes' }),
    ];

    const result = suggestOutfits({
      items: closet,
      weather: null,
      occasion: null,
      season: null,
      now: NOW,
      limit: 100,
    });

    if (result.kind !== 'ok') throw new Error('expected outfits');
    // Equal scores rank by id, so only the first PRUNE_TOP_N tops are ever combined.
    expect(result.outfits).toHaveLength(PRUNE_TOP_N);
    expect(idsOf(result.outfits[0].items)[0]).toBe('top-00');
  });

  it('a custom prune size changes how many candidates are combined', () => {
    const tops = Array.from({ length: 6 }, (_, i) => makeItem({ id: `top-${i}`, category: 'top' }));
    const closet = [
      ...tops,
      makeItem({ id: 'bottom-1', category: 'bottom' }),
      makeItem({ id: 'shoes-1', category: 'shoes' }),
    ];

    const result = suggestOutfits({
      items: closet,
      weather: null,
      occasion: null,
      season: null,
      now: NOW,
      pruneTopN: 3,
      limit: 100,
    });

    if (result.kind !== 'ok') throw new Error('expected outfits');
    expect(result.outfits).toHaveLength(3);
  });

  it('widens the search once when pruning left no valid outfit', () => {
    // 12 workout shoes rank first by id, but only the smart-casual pair fits formal clothes.
    const closet = [
      ...Array.from({ length: PRUNE_TOP_N }, (_, i) =>
        makeItem({
          id: `a-shoes-${String(i).padStart(2, '0')}`,
          category: 'shoes',
          formality: 'workout',
        }),
      ),
      makeItem({ id: 'z-shoes', category: 'shoes', formality: 'smart_casual' }),
      makeItem({ id: 'top-1', category: 'top', formality: 'formal' }),
      makeItem({ id: 'bottom-1', category: 'bottom', formality: 'formal' }),
    ];
    expect(PRUNE_TOP_N).toBeLessThan(FALLBACK_PRUNE_TOP_N);

    const { outfits } = suggestOk(closet);

    expect(idsOf(outfits[0].items)).toEqual(['top-1', 'bottom-1', 'z-shoes']);
  });
});

describe('Only eligible items', () => {
  it('Item in laundry: it does not appear in any suggestion', () => {
    const closet = [
      ...basicCloset(),
      makeItem({ id: 'top-laundry', category: 'top', status: 'in_laundry' }),
    ];

    for (const outfit of suggestOk(closet).outfits) {
      expect(idsOf(outfit.items)).not.toContain('top-laundry');
    }
  });

  it.each(['damaged', 'retired'] as const)(
    'Damaged or retired item: a %s item does not appear in any suggestion',
    (status) => {
      const closet = [...basicCloset(), makeItem({ id: 'top-out', category: 'top', status })];

      for (const outfit of suggestOk(closet).outfits) {
        expect(idsOf(outfit.items)).not.toContain('top-out');
      }
    },
  );

  it('an item with no season is eligible in every season', () => {
    const closet = basicCloset();
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      expect(suggest(closet, { season }).kind).toBe('ok');
    }
  });

  it('an item is left out of a season it is not marked for', () => {
    const closet = [
      makeItem({ id: 'top-winter', category: 'top', seasons: ['winter'] }),
      makeItem({ id: 'top-any', category: 'top' }),
      makeItem({ id: 'bottom-1', category: 'bottom' }),
      makeItem({ id: 'shoes-1', category: 'shoes' }),
    ];

    const summer = suggestOk(closet, { season: 'summer' });
    expect(summer.outfits.flatMap((o) => idsOf(o.items))).not.toContain('top-winter');

    const winter = suggestOk(closet, { season: 'winter' });
    expect(winter.outfits.flatMap((o) => idsOf(o.items))).toContain('top-winter');
  });

  it('with no season given, the season check is skipped', () => {
    const closet = [
      makeItem({ id: 'top-winter', category: 'top', seasons: ['winter'] }),
      makeItem({ id: 'bottom-1', category: 'bottom' }),
      makeItem({ id: 'shoes-1', category: 'shoes' }),
    ];
    expect(suggest(closet, { season: null }).kind).toBe('ok');
  });
});
