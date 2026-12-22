import { APPEARANCE_MODES, parseAppearanceMode } from '@/domain/appearance';

describe('Appearance choice', () => {
  it.each(APPEARANCE_MODES)('reads the stored mode %s', (mode) => {
    expect(parseAppearanceMode(mode)).toBe(mode);
  });

  it.each([null, '', 'Dark', 'sepia'])('Unrecognized stored choice: %p means system', (stored) => {
    expect(parseAppearanceMode(stored)).toBe('system');
  });
});
