import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { layerColor } from '@/domain/theme';

import { FavoritesList } from './favorites-list';
import { RatingHistoryList } from './rating-history-list';
import { RADIUS, SPACING, useMinTarget, useTheme } from './theme';
import { Text } from './themed';

const VIEWS = ['Favorites', 'History'] as const;

/** Saved outfits or past ratings, with a switch between them. Starts on favorites. */
export function OutfitsView() {
  const theme = useTheme();
  const minTarget = useMinTarget();
  const [view, setView] = useState<(typeof VIEWS)[number]>('Favorites');
  return (
    <View style={styles.container}>
      <View style={[styles.switch, { backgroundColor: layerColor(theme.chip) }]}>
        {VIEWS.map((name) => {
          const current = name === view;
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={name}
              accessibilityState={{ selected: current }}
              onPress={() => setView(name)}
              style={[
                styles.option,
                { minHeight: minTarget, minWidth: minTarget },
                current ? { backgroundColor: theme.barActive } : null,
              ]}
            >
              {/* Bold as well as filled, so the choice is not shown by color alone. */}
              <Text style={current ? [styles.current, { color: theme.onBarActive }] : styles.other}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {view === 'Favorites' ? <FavoritesList /> : <RatingHistoryList />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  switch: {
    flexDirection: 'row',
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    padding: SPACING.xs,
    borderRadius: RADIUS.pill,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
  },
  current: { fontSize: 16, fontWeight: '700' },
  other: { fontSize: 16 },
});
