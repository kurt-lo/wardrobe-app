import { Appearance } from 'react-native';

import { applyNativeAppearance } from '@/services/native-appearance';

describe('Native appearance override', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['system', 'auto'],
    ['light', 'light'],
    ['dark', 'dark'],
  ] as const)('%s sets the platform override to %s', (mode, override) => {
    const setColorScheme = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
    applyNativeAppearance(mode);
    expect(setColorScheme).toHaveBeenCalledWith(override);
  });
});
