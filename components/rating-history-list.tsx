import { useEffect } from 'react';
import { FlatList, StyleSheet } from 'react-native';

import type { Rating } from '@/domain/closet-types';

import { ActionButton } from './action-button';
import { useFeedbackStore } from './app-context';
import { labelOf } from './labels';
import { useBarClearance } from './bar-clearance';
import { SavedOutfitCard } from './saved-outfit-card';
import { SPACING } from './theme';
import { Text } from './themed';

function contextText(rating: Rating): string {
  const { temperatureC, rainProbability, occasion } = rating.context;
  const parts: string[] = [];
  if (temperatureC !== null) parts.push(`${temperatureC} °C`);
  if (rainProbability !== null) parts.push(`${rainProbability}% rain`);
  if (occasion) parts.push(occasion);
  return parts.length > 0 ? parts.join(' · ') : 'No weather or occasion';
}

/** Past ratings and worn outfits, newest first, each with a delete button. */
export function RatingHistoryList() {
  const ratings = useFeedbackStore((state) => state.ratings);
  const outfits = useFeedbackStore((state) => state.historyOutfits);
  const loadHistory = useFeedbackStore((state) => state.loadHistory);
  const deleteRating = useFeedbackStore((state) => state.deleteRating);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const clearance = useBarClearance();

  return (
    <FlatList
      contentContainerStyle={{ paddingBottom: clearance }}
      data={ratings}
      keyExtractor={(rating) => rating.id}
      ListEmptyComponent={<Text style={styles.empty}>No ratings yet.</Text>}
      renderItem={({ item: rating }) => {
        const outfit = rating.outfitId ? outfits[rating.outfitId] : undefined;
        const names = outfit
          ? outfit.items.map((item) => item.name).join(', ')
          : `${rating.itemIds.length} items`;
        const title = `${labelOf(rating.value)} on ${rating.ratedOn}`;
        return (
          <SavedOutfitCard label={`${title}: ${names}`} items={outfit?.items ?? []}>
            <Text variant="display" style={styles.title}>
              {title}
            </Text>
            <Text>{names}</Text>
            <Text style={styles.context}>{contextText(rating)}</Text>
            <ActionButton
              label="Delete"
              accessibilityLabel={`Delete ${rating.value} rating from ${rating.ratedOn}: ${names}`}
              onPress={() => deleteRating(rating.id)}
              variant="secondary"
            />
          </SavedOutfitCard>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  empty: { padding: SPACING.xl, textAlign: 'center' },
  title: { fontSize: 18, fontWeight: '600' },
  context: { marginBottom: 4 },
});
