import { StyleSheet, View } from 'react-native';

import { layerColor } from '@/domain/theme';

import { useTheme } from './theme';

/** Where each glow of the light backdrop sits: top left, right edge, bottom left. */
const GLOW_POSITIONS = ['5% 5%', '105% 40%', '0% 92%'];

/** The soft background behind a whole screen. Render it first; it takes no touches. */
export function Backdrop() {
  const theme = useTheme();
  const glows = theme.backdropStops.map((color, i) => {
    const from = layerColor({ color, opacity: 1 });
    const to = layerColor({ color, opacity: 0 });
    return `radial-gradient(circle at ${GLOW_POSITIONS[i % GLOW_POSITIONS.length]}, ${from}, ${to} 60%)`;
  });
  return (
    <View
      testID="backdrop"
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: theme.background },
        glows.length > 0 ? { experimental_backgroundImage: glows.join(', ') } : null,
      ]}
    />
  );
}
