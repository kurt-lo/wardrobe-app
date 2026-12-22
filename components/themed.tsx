import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { withFont, type FontVariant } from './fonts';
import { useTheme } from './theme';

interface TextProps extends NativeTextProps {
  /** `display` is the serif used for titles and clothing names. */
  variant?: FontVariant;
}

/**
 * Text in the theme's text color and the app's fonts. Use this instead of React Native's `Text`,
 * which is black in both appearances and would vanish on a dark background. It scales with the
 * system text size.
 */
export function Text({ style, variant = 'body', ...rest }: TextProps) {
  const theme = useTheme();
  return <NativeText {...rest} style={withFont(variant, [{ color: theme.text }, style])} />;
}
