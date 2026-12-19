import { DarkTheme, DefaultTheme } from 'expo-router';

import { paletteFor, type ColorScheme } from '@/domain/theme';

/** The navigation theme (headers, screen background) in the app's palette for the appearance. */
export function navigationTheme(scheme: ColorScheme | null | undefined) {
  const palette = paletteFor(scheme);
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.accent,
      background: palette.background,
      card: palette.background,
      text: palette.text,
      border: palette.border,
    },
  };
}
