import { FORMALITIES, type Formality, type Item } from './closet-types';

export const OCCASIONS = ['workout', 'casual', 'work', 'formal'] as const;
export type Occasion = (typeof OCCASIONS)[number];

/** The formality each occasion calls for. */
export const OCCASION_FORMALITY: Record<Occasion, Formality> = {
  workout: 'workout',
  casual: 'casual',
  work: 'smart_casual',
  formal: 'formal',
};

/** Items with no formality count as casual. */
export function formalityLevel(formality: Formality | null): number {
  return FORMALITIES.indexOf(formality ?? 'casual');
}

const levelOf = (item: Pick<Item, 'formality'>) => formalityLevel(item.formality);

function targetLevel(occasion: Occasion): number {
  return FORMALITIES.indexOf(OCCASION_FORMALITY[occasion]);
}

/** An item matches an occasion when it is at most one level from the level the occasion calls for. */
export function matchesOccasion(item: Pick<Item, 'formality'>, occasion: Occasion | null): boolean {
  return occasion === null || Math.abs(levelOf(item) - targetLevel(occasion)) <= 1;
}

/** 2 for an exact match, 1 for one level off, 0 when no occasion is selected. */
export function formalityFit(item: Pick<Item, 'formality'>, occasion: Occasion | null): number {
  if (occasion === null) return 0;
  return 2 - Math.abs(levelOf(item) - targetLevel(occasion));
}

/** All items in one outfit may differ by at most one formality level. */
export function isFormalityConsistent(items: readonly Pick<Item, 'formality'>[]): boolean {
  let lowest = Infinity;
  let highest = -Infinity;
  for (const item of items) {
    const level = levelOf(item);
    if (level < lowest) lowest = level;
    if (level > highest) highest = level;
  }
  return highest - lowest <= 1;
}
