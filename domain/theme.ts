export type ColorScheme = 'light' | 'dark';

/** Every color the UI uses. Screens never hard-code one, so both appearances stay readable. */
export interface Palette {
  /** Screen background. */
  background: string;
  /** Text on the background. */
  text: string;
  /** Raised or empty areas, such as a photo placeholder. Text on it is `text`. */
  surface: string;
  /** Outlines of inputs and buttons, and the accent for links and secondary buttons. */
  accent: string;
  /** Text on an `accent` fill, such as a primary button or a selected chip. */
  onAccent: string;
  /** Error text and the fill of a destructive button. */
  danger: string;
  /** Text on a `danger` fill. */
  onDanger: string;
  /** Error text on the background. */
  dangerText: string;
  /** Status text such as "Needs repair", on the background. */
  warningText: string;
  /** Outline of text inputs and chips. */
  border: string;
}

export const LIGHT_PALETTE: Palette = {
  background: '#ffffff',
  text: '#1a1a1a',
  surface: '#e8e8e8',
  accent: '#1f3a5f',
  onAccent: '#ffffff',
  danger: '#b00020',
  onDanger: '#ffffff',
  dangerText: '#b00020',
  warningText: '#8a4b00',
  border: '#767676',
};

export const DARK_PALETTE: Palette = {
  background: '#121212',
  text: '#f2f2f2',
  surface: '#2a2a2a',
  accent: '#8fb4e8',
  onAccent: '#0b1a2e',
  danger: '#b00020',
  onDanger: '#ffffff',
  dangerText: '#ff8a80',
  warningText: '#ffb74d',
  border: '#8c8c8c',
};

export const paletteFor = (scheme: ColorScheme | null | undefined): Palette =>
  scheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;

/** The text and the color behind it, for every pairing the UI draws. Each must meet WCAG AA. */
export const TEXT_PAIRINGS: readonly (readonly [keyof Palette, keyof Palette])[] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['accent', 'background'],
  ['onAccent', 'accent'],
  ['onDanger', 'danger'],
  ['dangerText', 'background'],
  ['warningText', 'background'],
];

/** WCAG 2.1 AA contrast for normal text. */
export const MIN_TEXT_CONTRAST = 4.5;

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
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
