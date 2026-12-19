import { Text as NativeText, type TextProps } from 'react-native';

import { useTheme } from './theme';

/**
 * Text in the theme's text color. Use this instead of React Native's `Text`, which is black in both
 * appearances and would vanish on a dark background. It scales with the system text size.
 */
export function Text({ style, ...rest }: TextProps) {
  const theme = useTheme();
  return <NativeText {...rest} style={[{ color: theme.text }, style]} />;
}
