import type { Category } from '@/domain/closet-types';
import { outfitPictureLayout } from '@/domain/outfit-picture';

const pieces = (...categories: Category[]) =>
  categories.map((category, index) => ({ id: `${category}-${index}`, category }));

const columnsOf = (...categories: Category[]) =>
  outfitPictureLayout(pieces(...categories)).columns.map((column) =>
    column.items.map((item) => item.category),
  );

describe('Outfit shown as one picture (layout)', () => {
  const cores: Category[][] = [['top', 'bottom'], ['dress']];
  const extras: Category[][] = [
    [],
    ['outerwear'],
    ['accessory'],
    ['accessory', 'accessory'],
    ['outerwear', 'accessory'],
    ['outerwear', 'accessory', 'accessory'],
  ];
  const outfits = cores.flatMap((core) => extras.map((extra) => [...core, 'shoes', ...extra]));

  it.each(outfits.map((outfit) => [outfit.join(', '), outfit] as const))(
    'shows every item exactly once: %s',
    (_name, outfit) => {
      const items = pieces(...(outfit as Category[]));
      const layout = outfitPictureLayout(items);
      const shown = layout.columns.flatMap((column) => column.items.map((item) => item.id));
      expect([...shown].sort()).toEqual(items.map((item) => item.id).sort());
      expect(layout.columns).toHaveLength(2);
    },
  );

  it.each(outfits.map((outfit) => [outfit.join(', '), outfit] as const))(
    'keeps every tile between a tall and a wide photo: %s',
    (_name, outfit) => {
      const { aspectRatio, columns } = outfitPictureLayout(pieces(...(outfit as Category[])));
      const total = columns.reduce((sum, column) => sum + column.weight, 0);
      for (const column of columns) {
        const tile = aspectRatio * (column.weight / total) * column.items.length;
        expect(tile).toBeGreaterThanOrEqual(0.45);
        expect(tile).toBeLessThanOrEqual(1.35);
      }
    },
  );

  it('puts the shoes under the top when there is nothing else beside them', () => {
    expect(columnsOf('top', 'bottom', 'shoes')).toEqual([['top', 'shoes'], ['bottom']]);
  });

  it('Picture with a cap: the cap is above the shoes, beside the top and bottom', () => {
    expect(columnsOf('top', 'bottom', 'shoes', 'accessory')).toEqual([
      ['top', 'bottom'],
      ['accessory', 'shoes'],
    ]);
  });

  it('Picture of a dress outfit: the dress fills one side', () => {
    expect(columnsOf('dress', 'shoes')).toEqual([['dress'], ['shoes']]);
    expect(columnsOf('dress', 'outerwear', 'shoes', 'accessory')).toEqual([
      ['dress'],
      ['accessory', 'outerwear', 'shoes'],
    ]);
  });

  it('leaves out an empty column', () => {
    expect(columnsOf('top')).toEqual([['top']]);
  });
});
