import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionButton } from './action-button';
import { useFeedbackStore } from './app-context';
import { Card } from './card';
import { IconButton } from './icon-button';
import { labelOf } from './labels';
import { hasOutfitPicture, OutfitPicture } from './outfit-picture';
import { SPACING, useTheme } from './theme';
import { Text } from './themed';

interface OutfitDetailsProps {
  outfitKey: string;
  /** Called when the outfit was worn or rejected, so the ready outfits are next. */
  onDone: () => void;
}

/** One suggested outfit: its picture, its actions and what is in it. */
export function OutfitDetails({ outfitKey, onDone }: OutfitDetailsProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const result = useFeedbackStore((state) => state.result);
  const favorites = useFeedbackStore((state) => state.favorites);
  const aiReason = useFeedbackStore((state) => state.aiReasons[outfitKey]);
  const saveFavorite = useFeedbackStore((state) => state.saveFavorite);
  const logWorn = useFeedbackStore((state) => state.logWorn);
  const reject = useFeedbackStore((state) => state.reject);
  // Kept from the first render: the ready outfits change as soon as this one is worn or rejected.
  const [outfit] = useState(() =>
    result?.kind === 'ok' ? result.outfits.find(({ key }) => key === outfitKey) : undefined,
  );
  const [busy, setBusy] = useState(false);

  if (!outfit) {
    return (
      <Text accessibilityRole="alert" style={styles.gone}>
        This outfit is no longer in your suggestions.
      </Text>
    );
  }

  const ids = new Set(outfit.items.map((item) => item.id));
  const isFavorite = favorites.some(
    ({ items }) =>
      items.length === ids.size && items.every(({ itemId }) => itemId !== null && ids.has(itemId)),
  );
  /** One action at a time, so a double tap cannot log the outfit twice. */
  const finish = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      onDone();
    } finally {
      setBusy(false);
    }
  };

  const pictured = hasOutfitPicture(outfit.items);
  const actions = (
    <View style={styles.actions}>
      <View style={styles.main}>
        <ActionButton label="Wear today" onPress={() => finish(() => logWorn(outfit))} />
      </View>
      <IconButton
        icon={isFavorite ? 'favorite' : 'heart'}
        label={isFavorite ? 'Saved to favorites' : 'Save to favorites'}
        onPress={() => saveFavorite(outfit)}
      />
      <IconButton icon="reject" label="Reject" onPress={() => finish(() => reject(outfit))} />
    </View>
  );

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACING.lg }]}
    >
      <Card accessibilityLabel="Suggested outfit">
        <OutfitPicture items={outfit.items} />
        {/* Under the picture, so the main action is on screen without scrolling. */}
        {pictured ? actions : null}
        {outfit.items.map((item) => (
          <Text key={item.id} style={styles.item}>
            <Text variant="display" style={styles.name}>
              {item.name}
            </Text>
            <Text style={{ color: theme.highlight }}>
              {` · ${labelOf(item.category)} · ${item.color}`}
            </Text>
          </Text>
        ))}
        {aiReason ? <Text style={styles.note}>{`AI note: ${aiReason}`}</Text> : null}
        {outfit.includesRecentlyWorn ? (
          <Text style={styles.note}>Includes something you wore recently.</Text>
        ) : null}
        {isFavorite ? (
          <Text accessibilityLiveRegion="polite" style={styles.note}>
            Saved to favorites.
          </Text>
        ) : null}
        {pictured ? null : actions}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: SPACING.lg },
  gone: { margin: SPACING.lg },
  item: { marginBottom: SPACING.sm },
  name: { fontSize: 20, fontWeight: '600' },
  note: { marginTop: 6, fontStyle: 'italic' },
  actions: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    marginVertical: SPACING.md,
  },
  main: { flex: 1 },
});
