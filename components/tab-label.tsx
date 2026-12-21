import type { ReactNode } from 'react';
import { StyleSheet, type ColorValue } from 'react-native';

import { Text } from './themed';

interface TabLabelProps {
  focused: boolean;
  /** The tint the tab bar picked for the current state. */
  color: ColorValue;
  children: ReactNode;
}

/**
 * A tab's text. The current tab is bold and underlined as well as tinted, so it is not marked by
 * color alone. The label follows the system text size, then shrinks to fit its tab on one line
 * rather than clipping (a wrapped second line was clipped by the tab bar on Android).
 */
export function TabLabel({ focused, color, children }: TabLabelProps) {
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.5}
      style={[styles.label, { color }, focused ? styles.current : null]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  // Stretching gives the text the tab's width, which is what it shrinks to fit.
  label: { fontSize: 14, textAlign: 'center', alignSelf: 'stretch' },
  current: { fontWeight: '700', textDecorationLine: 'underline' },
});
