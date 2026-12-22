import { FlatList, StyleSheet } from 'react-native';

import type { Outfit } from '@/domain/closet-types';

import { ActionButton } from './action-button';
import { useFeedbackStore } from './app-context';
import { useBarClearance } from './bar-clearance';
import { SavedOutfitCard } from './saved-outfit-card';
import { SPACING } from './theme';
import { Text } from './themed';

const namesOf = (outfit: Outfit) => outfit.items.map((item) => item.name).join(', ');

export function FavoritesList() {
  const favorites = useFeedbackStore((state) => state.favorites);
  const removeFavorite = useFeedbackStore((state) => state.removeFavorite);

  const clearance = useBarClearance();

  return (
    <FlatList
      contentContainerStyle={{ paddingBottom: clearance }}
      data={favorites}
      keyExtractor={(outfit) => outfit.id}
      ListEmptyComponent={<Text style={styles.empty}>No favorite outfits yet.</Text>}
      renderItem={({ item: outfit }) => (
        <SavedOutfitCard label={`Favorite outfit: ${namesOf(outfit)}`} items={outfit.items}>
          <Text variant="display" style={styles.names}>
            {namesOf(outfit)}
          </Text>
          {outfit.occasion ? <Text>Occasion: {outfit.occasion}</Text> : null}
          <ActionButton
            label="Remove"
            accessibilityLabel={`Remove ${namesOf(outfit)} from favorites`}
            onPress={() => removeFavorite(outfit.id)}
            variant="secondary"
          />
        </SavedOutfitCard>
      )}
    />
  );
}

const styles = StyleSheet.create({
  empty: { padding: SPACING.xl, textAlign: 'center' },
  names: { fontSize: 18, fontWeight: '600', marginBottom: 4 },
});
