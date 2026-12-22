export type ColorScheme = 'light' | 'dark';

/** A color drawn over whatever is behind it. `opacity` runs from 0 (invisible) to 1 (solid). */
export interface Layer {
  /** `#rrggbb`. */
  color: string;
  opacity: number;
}

/** Every color the UI uses. Screens never hard-code one, so both appearances stay readable. */
export interface Palette {
  /** Screen background, and the base of the backdrop. */
  background: string;
  /** Soft glows drawn over `background`. Empty for a flat backdrop. */
  backdropStops: readonly string[];
  /** Text on the background, cards, tiles and chips. */
  text: string;
  /** Secondary text on the background and cards. Not on tiles, where the dark one is too faint. */
  mutedText: string;
  /** Cards and round icon buttons. */
  card: Layer;
  /** The area behind a photo, and its placeholder. Drawn on a card. */
  tile: Layer;
  /** A chip that is not selected. */
  chip: Layer;
  /** The main action, a selected chip, and the text of links and secondary buttons. */
  accent: string;
  /** Small warm details, such as what kind of item a name is. On the background and cards. */
  highlight: string;
  /** Text on an `accent` fill. */
  onAccent: string;
  /** The fill of a destructive button. */
  danger: string;
  /** Text on a `danger` fill. */
  onDanger: string;
  /** Error text on the background and cards. */
  dangerText: string;
  /** Status text such as "Needs repair", on the background and cards. */
  warningText: string;
  /** Outline of text inputs and chips. */
  border: string;
  /** The floating bar over blurred content. */
  barTint: Layer;
  /** The floating bar where blur is unavailable or not wanted. */
  barSolid: string;
  /** The pill behind the current tab. */
  barActive: string;
  /** The current tab's icon and name. */
  onBarActive: string;
  /** The soft shadow under floating controls. */
  shadow: Layer;
}

/**
 * How solid the floating bar is over blurred content. Any photo can scroll behind it, so this keeps
 * its labels at 4.5:1 even over pure black or pure white.
 */
export const BAR_TINT_OPACITY = 0.72;

export const LIGHT_PALETTE: Palette = {
  background: '#efe6d9',
  backdropStops: ['#f3c9a4', '#a9c6cf', '#c9cfa6'],
  text: '#1c2420',
  mutedText: '#475049',
  card: { color: '#ffffff', opacity: 0.5 },
  tile: { color: '#ffffff', opacity: 0.42 },
  chip: { color: '#ffffff', opacity: 0.65 },
  accent: '#1d3a31',
  highlight: '#7d3212',
  onAccent: '#ffffff',
  danger: '#b00020',
  onDanger: '#ffffff',
  dangerText: '#8f0019',
  warningText: '#6b3800',
  border: '#5f6a62',
  barTint: { color: '#ffffff', opacity: BAR_TINT_OPACITY },
  barSolid: '#f7f2ea',
  barActive: '#ffffff',
  onBarActive: '#1c2420',
  shadow: { color: '#46371e', opacity: 0.18 },
};

export const DARK_PALETTE: Palette = {
  background: '#17181a',
  backdropStops: [],
  text: '#f6f6f6',
  mutedText: '#b4b6ba',
  card: { color: '#242629', opacity: 1 },
  tile: { color: '#4a4e55', opacity: 1 },
  chip: { color: '#34373b', opacity: 1 },
  accent: '#ffffff',
  highlight: '#f0b48c',
  onAccent: '#0a0a0a',
  danger: '#b00020',
  onDanger: '#ffffff',
  dangerText: '#ff8a80',
  warningText: '#ffb74d',
  border: '#8c8c8c',
  barTint: { color: '#17181a', opacity: BAR_TINT_OPACITY },
  barSolid: '#34373b',
  barActive: '#ffffff',
  onBarActive: '#0a0a0a',
  shadow: { color: '#000000', opacity: 0.45 },
};

export const paletteFor = (scheme: ColorScheme | null | undefined): Palette =>
  scheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;

const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** The layer as a color a style accepts. */
export function layerColor({ color, opacity }: Layer): string {
  return `rgba(${channels(color).join(', ')}, ${opacity})`;
}

/** The solid `#rrggbb` that shows when `layer` is drawn over the solid color `behind`. */
export function composite(layer: Layer, behind: string): string {
  const under = channels(behind);
  const mixed = channels(layer.color).map((value, i) =>
    Math.round(value * layer.opacity + under[i] * (1 - layer.opacity)),
  );
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

export type SurfaceName =
  'background' | 'card' | 'tile' | 'chip' | 'accent' | 'danger' | 'bar' | 'barActive';

/** Every solid color that can show on a surface, for each color that can be behind it. */
export function surfaceColors(palette: Palette, surface: SurfaceName): string[] {
  const backdrop = [palette.background, ...palette.backdropStops];
  const cards = backdrop.map((color) => composite(palette.card, color));
  switch (surface) {
    case 'background':
      return backdrop;
    case 'card':
      return cards;
    case 'tile':
      return cards.map((color) => composite(palette.tile, color));
    case 'chip':
      // Chips sit directly on the background or on a card.
      return [...backdrop, ...cards].map((color) => composite(palette.chip, color));
    case 'accent':
      return [palette.accent];
    case 'danger':
      return [palette.danger];
    case 'bar':
      // A photo of any color can be behind the bar; black and white are the extremes.
      return [
        palette.barSolid,
        composite(palette.barTint, '#000000'),
        composite(palette.barTint, '#ffffff'),
      ];
    case 'barActive':
      return [palette.barActive];
  }
}

type TextRole =
  | 'text'
  | 'mutedText'
  | 'accent'
  | 'highlight'
  | 'onAccent'
  | 'onDanger'
  | 'dangerText'
  | 'warningText'
  | 'onBarActive';

/** The text and the surface behind it, for every pairing the UI draws. Each must meet WCAG AA. */
export const TEXT_PAIRINGS: readonly (readonly [TextRole, SurfaceName])[] = [
  ['text', 'background'],
  ['text', 'card'],
  ['text', 'tile'],
  ['text', 'chip'],
  ['text', 'bar'],
  ['mutedText', 'background'],
  ['mutedText', 'card'],
  ['accent', 'background'],
  ['accent', 'card'],
  ['accent', 'chip'],
  ['highlight', 'background'],
  ['highlight', 'card'],
  ['onAccent', 'accent'],
  ['onDanger', 'danger'],
  ['dangerText', 'background'],
  ['dangerText', 'card'],
  ['warningText', 'background'],
  ['warningText', 'card'],
  ['onBarActive', 'barActive'],
];

/** WCAG 2.1 AA contrast for normal text. */
export const MIN_TEXT_CONTRAST = 4.5;

/** WCAG 2.1 AA contrast for icons and the outlines of controls. */
export const MIN_ICON_CONTRAST = 3;

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG 2.1 contrast ratio between two `#rrggbb` colors, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Smallest touch target, in points: 44 on iOS and 48 on Android. */
export const MIN_TOUCH_TARGET = { ios: 44, android: 48 } as const;

export const minTouchTarget = (platform: string): number =>
  platform === 'android' ? MIN_TOUCH_TARGET.android : MIN_TOUCH_TARGET.ios;
