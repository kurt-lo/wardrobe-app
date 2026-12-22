import { StyleSheet, View, type ViewProps } from 'react-native';

import { layerColor } from '@/domain/theme';

import { RADIUS, SPACING, useTheme } from './theme';

/** A rounded translucent panel. Not blurred: the backdrop behind it is already smooth. */
export function Card({ style, ...rest }: ViewProps) {
  const theme = useTheme();
  return (
    <View {...rest} style={[styles.card, { backgroundColor: layerColor(theme.card) }, style]} />
  );
}

const styles = StyleSheet.create({ card: { borderRadius: RADIUS.lg, padding: SPACING.lg } });
