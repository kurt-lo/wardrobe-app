import {
  composite,
  contrastRatio,
  DARK_PALETTE,
  layerColor,
  LIGHT_PALETTE,
  MIN_ICON_CONTRAST,
  MIN_TEXT_CONTRAST,
  minTouchTarget,
  paletteFor,
  surfaceColors,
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
    it.each(TEXT_PAIRINGS)(
      'Text over the light background: %s on %s meets 4.5:1 at every color behind it',
      (role, surface) => {
        for (const behind of surfaceColors(palette, surface)) {
          expect(contrastRatio(palette[role], behind)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
        }
      },
    );

    it('Bar over a photo: labels meet 4.5:1 and icons 3:1 over a black and a white photo', () => {
      for (const photo of ['#000000', '#ffffff']) {
        const contrast = contrastRatio(palette.text, composite(palette.barTint, photo));
        expect(contrast).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
        expect(contrast).toBeGreaterThanOrEqual(MIN_ICON_CONTRAST);
      }
    });

    it('outlines are visible against every background color and on cards', () => {
      for (const surface of ['background', 'card'] as const) {
        for (const behind of surfaceColors(palette, surface)) {
          expect(contrastRatio(palette.border, behind)).toBeGreaterThanOrEqual(MIN_ICON_CONTRAST);
        }
      }
    });
  });

  it('checks the light background at its base and at every glow', () => {
    expect(surfaceColors(LIGHT_PALETTE, 'background')).toEqual([
      LIGHT_PALETTE.background,
      ...LIGHT_PALETTE.backdropStops,
    ]);
    expect(surfaceColors(LIGHT_PALETTE, 'card')).toHaveLength(4);
  });

  it('blends a layer over the color behind it', () => {
    expect(composite({ color: '#ffffff', opacity: 0.5 }, '#000000')).toBe('#808080');
    expect(composite({ color: '#123456', opacity: 1 }, '#ffffff')).toBe('#123456');
    expect(composite({ color: '#123456', opacity: 0 }, '#0a0b0c')).toBe('#0a0b0c');
  });

  it('writes a layer as a color a style accepts', () => {
    expect(layerColor({ color: '#ff8000', opacity: 0.4 })).toBe('rgba(255, 128, 0, 0.4)');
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
