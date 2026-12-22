import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_400Regular_Italic } from '@expo-google-fonts/figtree/400Regular_Italic';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { Fraunces_500Medium } from '@expo-google-fonts/fraunces/500Medium';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { loadAsync } from 'expo-font';
import { StyleSheet, type StyleProp, type TextStyle } from 'react-native';

/** `display` is the serif for titles and clothing names. `body` is for everything else. */
export type FontVariant = 'body' | 'display';

const isHeavy = (weight: TextStyle['fontWeight'], from: number): boolean =>
  weight === 'bold' ? from <= 700 : Number(weight) >= from;

/** The bundled font file for a style. Each weight is its own family on Android. */
export function fontFamilyFor(variant: FontVariant, style: TextStyle): string {
  const { fontWeight, fontStyle } = style;
  if (variant === 'display') {
    return isHeavy(fontWeight, 600) ? 'Fraunces_600SemiBold' : 'Fraunces_500Medium';
  }
  if (isHeavy(fontWeight, 700)) return 'Figtree_700Bold';
  if (isHeavy(fontWeight, 600)) return 'Figtree_600SemiBold';
  return fontStyle === 'italic' ? 'Figtree_400Regular_Italic' : 'Figtree_400Regular';
}

/** Adds the font to a style, and clears weight and slant so the system does not fake them again. */
export function withFont(variant: FontVariant, style: StyleProp<TextStyle>): TextStyle {
  const flat = StyleSheet.flatten(style) ?? {};
  return {
    ...flat,
    fontFamily: fontFamilyFor(variant, flat),
    fontWeight: 'normal',
    fontStyle: 'normal',
  };
}

/** Loads the bundled fonts. The app still opens, in the system font, if one cannot be read. */
export async function loadFonts(): Promise<void> {
  try {
    await loadAsync({
      Figtree_400Regular,
      Figtree_400Regular_Italic,
      Figtree_600SemiBold,
      Figtree_700Bold,
      Fraunces_500Medium,
      Fraunces_600SemiBold,
    });
  } catch (error) {
    console.warn('Could not load the app fonts', error);
  }
}
