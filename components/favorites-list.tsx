import { FlatList, StyleSheet, View } from 'react-native';

import type { Outfit } from '@/domain/closet-types';

import { ActionButton } from './action-button';
import { useFeedbackStore } from './app-context';
import { SPACING } from './theme';
import { Text } from './themed';

const namesOf = (outfit: Outfit) => outfit.items.map((item) => item.name).join(', ');

export function FavoritesList() {
  const favorites = useFeedbackStore((state) => state.favorites);
  const removeFavorite = useFeedbackStore((state) => state.removeFavorite);

  return (
    <FlatList
      data={favorites}
      keyExtractor={(outfit) => outfit.id}
      ListEmptyComponent={<Text style={styles.empty}>No favorite outfits yet.</Text>}
      renderItem={({ item: outfit }) => (
        <View style={styles.row} accessibilityLabel={`Favorite outfit: ${namesOf(outfit)}`}>
          <Text style={styles.names}>{namesOf(outfit)}</Text>
          {outfit.occasion ? <Text>Occasion: {outfit.occasion}</Text> : null}
          <ActionButton
            label={`Remove ${namesOf(outfit)} from favorites`}
            onPress={() => removeFavorite(outfit.id)}
            variant="secondary"
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  empty: { padding: SPACING.xl, textAlign: 'center' },
  row: { padding: SPACING.lg },
  names: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
});
