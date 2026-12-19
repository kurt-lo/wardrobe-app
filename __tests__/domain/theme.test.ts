import {
  contrastRatio,
  DARK_PALETTE,
  LIGHT_PALETTE,
  MIN_TEXT_CONTRAST,
  minTouchTarget,
  paletteFor,
  TEXT_PAIRINGS,
  type Palette,
} from '@/domain/theme';

describe('Touch targets and contrast (palette)', () => {
  it('measures contrast the way WCAG does', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 1);
    expect(contrastRatio('#ffffff', '#000000')).toBe(contrastRatio('#000000', '#ffffff'));
  });

  describe.each([
    ['light', LIGHT_PALETTE],
    ['dark', DARK_PALETTE],
  ] as const)('%s palette', (_name, palette: Palette) => {
    it.each(TEXT_PAIRINGS)('%s on %s meets 4.5:1 for text', (foreground, background) => {
      expect(contrastRatio(palette[foreground], palette[background])).toBeGreaterThanOrEqual(
        MIN_TEXT_CONTRAST,
      );
    });

    it('outlines are visible against the background', () => {
      expect(contrastRatio(palette.border, palette.background)).toBeGreaterThanOrEqual(3);
    });
  });

  it('uses a 44 pt target on iOS and a 48 dp target on Android', () => {
    expect(minTouchTarget('ios')).toBe(44);
    expect(minTouchTarget('android')).toBe(48);
    expect(minTouchTarget('web')).toBe(44);
  });

  it('Appearance: picks the dark palette for dark and light for anything else', () => {
    expect(paletteFor('dark')).toBe(DARK_PALETTE);
    expect(paletteFor('light')).toBe(LIGHT_PALETTE);
    expect(paletteFor(null)).toBe(LIGHT_PALETTE);
  });
});
