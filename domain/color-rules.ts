/** Neutrals go with every color. */
export const NEUTRAL_COLORS: readonly string[] = [
  'black',
  'white',
  'gray',
  'beige',
  'navy',
  'brown',
];

/** Two colors this close on the color wheel (degrees) are analogous. */
export const ANALOGOUS_MAX_DEG = 30;
/** Two colors this close to opposite (180°) are complementary. */
export const COMPLEMENTARY_TOLERANCE_DEG = 30;

/** Hue on the color wheel, in degrees, for the non-neutral colors the app knows by name. */
const HUES: Readonly<Record<string, number>> = {
  red: 0,
  maroon: 0,
  burgundy: 345,
  coral: 15,
  orange: 30,
  mustard: 45,
  gold: 50,
  yellow: 60,
  lime: 90,
  olive: 80,
  green: 120,
  mint: 150,
  teal: 180,
  turquoise: 175,
  cyan: 180,
  blue: 240,
  indigo: 255,
  lavender: 270,
  violet: 270,
  purple: 280,
  magenta: 300,
  pink: 330,
};

export function normalizeColor(color: string): string {
  const name = color.trim().toLowerCase();
  return name === 'grey' ? 'gray' : name;
}

export function isNeutralColor(color: string): boolean {
  return NEUTRAL_COLORS.includes(normalizeColor(color));
}

/** Null for a color with no known hue (free text the app does not recognise). */
export function hueOf(color: string): number | null {
  return HUES[normalizeColor(color)] ?? null;
}

function hueDistance(a: number, b: number): number {
  const difference = Math.abs(a - b) % 360;
  return Math.min(difference, 360 - difference);
}

/**
 * Neutrals fit everything. Two non-neutral colors fit when they are the same, analogous or
 * complementary. A color with no known hue is never judged incompatible.
 */
export function areColorsCompatible(a: string, b: string): boolean {
  const first = normalizeColor(a);
  const second = normalizeColor(b);
  if (isNeutralColor(first) || isNeutralColor(second) || first === second) return true;

  const hueA = hueOf(first);
  const hueB = hueOf(second);
  if (hueA === null || hueB === null) return true;

  const distance = hueDistance(hueA, hueB);
  return distance <= ANALOGOUS_MAX_DEG || 180 - distance <= COMPLEMENTARY_TOLERANCE_DEG;
}

export interface ColorAssessment {
  /** False when three or more distinct non-neutral colors appear. */
  valid: boolean;
  /** Pairs of distinct non-neutral colors that clash. Each one costs a score penalty. */
  incompatiblePairs: number;
}

export const MAX_NON_NEUTRAL_COLORS = 2;

export function assessColors(colors: readonly string[]): ColorAssessment {
  const distinct = [
    ...new Set(colors.map(normalizeColor).filter((color) => !isNeutralColor(color))),
  ];
  if (distinct.length > MAX_NON_NEUTRAL_COLORS) return { valid: false, incompatiblePairs: 0 };

  let incompatiblePairs = 0;
  for (let i = 0; i < distinct.length; i++) {
    for (let j = i + 1; j < distinct.length; j++) {
      if (!areColorsCompatible(distinct[i], distinct[j])) incompatiblePairs += 1;
    }
  }
  return { valid: true, incompatiblePairs };
}
