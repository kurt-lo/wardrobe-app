import type { Category } from './closet-types';

export interface PictureColumn<T> {
  /** Share of the picture's width, relative to the other column. */
  weight: number;
  /** Top to bottom, all the same size. */
  items: T[];
}

export interface OutfitPictureLayout<T> {
  /** Width divided by height of the whole picture. */
  aspectRatio: number;
  columns: PictureColumn<T>[];
}

/** The right column runs head to toe. */
const SIDE_ORDER: readonly Category[] = ['accessory', 'outerwear', 'shoes'];

/** Picture shape and right-column weight by number of side items, so tiles stay near portrait. */
const SEPARATES_SHAPES = [
  { aspectRatio: 0.8, sideWeight: 1 },
  { aspectRatio: 0.8, sideWeight: 1 },
  { aspectRatio: 0.8, sideWeight: 1 },
  { aspectRatio: 0.8, sideWeight: 0.8 },
  { aspectRatio: 0.8, sideWeight: 0.6 },
] as const;
const DRESS_SHAPES = [
  { aspectRatio: 0.75, sideWeight: 1 },
  { aspectRatio: 1.4, sideWeight: 1 },
  { aspectRatio: 1, sideWeight: 1 },
  { aspectRatio: 0.85, sideWeight: 0.7 },
  { aspectRatio: 0.75, sideWeight: 0.6 },
] as const;

/**
 * Arranges the items of an outfit into one picture of two columns: the main clothes on the left and
 * accessories, outerwear and shoes on the right. Every item appears exactly once.
 */
export function outfitPictureLayout<T extends { category: Category }>(
  items: readonly T[],
): OutfitPictureLayout<T> {
  const of = (category: Category) => items.filter((item) => item.category === category);
  const tops = of('top');
  const bottoms = of('bottom');
  const dresses = of('dress');
  const main = [...dresses, ...tops, ...bottoms];
  const side = SIDE_ORDER.flatMap(of);

  // Three pieces: one side item alone would be a thin strip, so the long bottom takes that column.
  if (dresses.length === 0 && tops.length === 1 && bottoms.length === 1 && side.length === 1) {
    return {
      aspectRatio: 1,
      columns: [
        { weight: 1, items: [...tops, ...side] },
        { weight: 1, items: bottoms },
      ],
    };
  }

  const shapes = dresses.length > 0 ? DRESS_SHAPES : SEPARATES_SHAPES;
  const { aspectRatio, sideWeight } = shapes[Math.min(side.length, shapes.length - 1)];
  return {
    aspectRatio,
    columns: [
      { weight: 1, items: main },
      { weight: sideWeight, items: side },
    ].filter((column) => column.items.length > 0),
  };
}
