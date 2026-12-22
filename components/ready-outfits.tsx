import { useEffect } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { OCCASIONS } from '@/domain/formality';
import { mainItems, type SuggestedOutfit } from '@/domain/outfit-engine';
import { layerColor } from '@/domain/theme';
import { logPerf } from '@/services/perf-log';

import { useClosetStore, useFeedbackStore } from './app-context';
import { useBarClearance } from './bar-clearance';
import { ChipGroup } from './choice-chips';
import { IconButton } from './icon-button';
import { OutfitPicture } from './outfit-picture';
import { ONE_COLUMN_FONT_SCALE, RADIUS, SPACING, useTheme } from './theme';
import { Text } from './themed';
import { WeatherStatus } from './weather-status';

const namesOf = (items: readonly { name: string }[]) => items.map(({ name }) => name).join(', ');

function OutfitCard({
  outfit,
  wide,
  onPress,
}: {
  outfit: SuggestedOutfit;
  wide: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Outfit: ${namesOf(outfit.items)}`}
      onPress={onPress}
      style={[
        styles.card,
        wide ? styles.wide : styles.half,
        { backgroundColor: layerColor(theme.card) },
      ]}
    >
      <OutfitPicture items={outfit.items} small />
      <Text variant="display" style={styles.names}>
        {namesOf(mainItems(outfit.items))}
      </Text>
    </Pressable>
  );
}

interface ReadyOutfitsProps {
  /** Whether the screen is showing. Outfits are only prepared while it is. */
  active: boolean;
  onOpen: (outfitKey: string) => void;
}

/** Outfits that are ready without asking, filtered by occasion. */
export function ReadyOutfits({ active, onOpen }: ReadyOutfitsProps) {
  const theme = useTheme();
  const clearance = useBarClearance();
  const { fontScale } = useWindowDimensions();
  const items = useClosetStore((state) => state.items);
  const occasion = useFeedbackStore((state) => state.occasion);
  const result = useFeedbackStore((state) => state.result);
  const notice = useFeedbackStore((state) => state.notice);
  const aiStatus = useFeedbackStore((state) => state.aiStatus);
  const aiNotice = useFeedbackStore((state) => state.aiNotice);
  const setOccasion = useFeedbackStore((state) => state.setOccasion);
  const prepare = useFeedbackStore((state) => state.prepare);
  const suggest = useFeedbackStore((state) => state.suggest);

  // Also runs when the closet changed, so a deleted item never stays in an outfit.
  useEffect(() => {
    if (active) void prepare();
  }, [active, items, prepare]);

  // The day or the weather may have changed while the app was in the background.
  useEffect(() => {
    if (!active) return undefined;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void prepare();
    });
    return () => subscription.remove();
  }, [active, prepare]);

  const ready = result !== null;
  useEffect(() => {
    if (ready) logPerf('outfits_ready');
  }, [ready]);

  const outfits = result?.kind === 'ok' ? result.outfits : [];
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: clearance }]}>
      <ChipGroup
        label="Occasion"
        options={OCCASIONS}
        selected={occasion ? [occasion] : []}
        onToggle={(value) => void setOccasion(occasion === value ? null : value)}
      />
      {notice ? (
        <Text accessibilityRole="alert" style={styles.note}>
          {notice}
        </Text>
      ) : null}

      {result === null ? (
        <View style={styles.loading}>
          <ActivityIndicator color={theme.accent} />
          <Text>Getting your outfits ready...</Text>
        </View>
      ) : (
        <View style={styles.summary}>
          <View style={styles.summaryText}>
            {outfits.length > 0 ? (
              <Text variant="display" style={styles.count}>
                {outfits.length === 1 ? '1 outfit for you' : `${outfits.length} outfits for you`}
              </Text>
            ) : null}
            {result.kind === 'no_valid_outfit' ? (
              <Text accessibilityRole="alert" style={[styles.problem, { color: theme.dangerText }]}>
                {result.message}
              </Text>
            ) : null}
            <WeatherStatus onCityChosen={suggest} />
          </View>
          <IconButton icon="refresh" label="Refresh outfits" onPress={suggest} />
        </View>
      )}
      {aiStatus === 'ranking' ? (
        <Text style={styles.note}>Asking AI to rank these outfits...</Text>
      ) : null}
      {aiNotice ? (
        <Text accessibilityRole="alert" style={styles.note}>
          {aiNotice}
        </Text>
      ) : null}

      <View style={styles.grid}>
        {outfits.map((outfit) => (
          <OutfitCard
            key={outfit.key}
            outfit={outfit}
            wide={fontScale >= ONE_COLUMN_FONT_SCALE}
            onPress={() => onOpen(outfit.key)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: SPACING.lg },
  loading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  summary: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md },
  summaryText: { flex: 1 },
  count: { fontSize: 22, fontWeight: '600' },
  problem: { fontWeight: '600' },
  note: { marginVertical: 6, fontStyle: 'italic' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: SPACING.md,
    marginTop: SPACING.md,
  },
  card: { borderRadius: RADIUS.lg, padding: SPACING.sm },
  half: { width: '48.5%' },
  wide: { width: '100%' },
  names: { marginTop: SPACING.sm, marginHorizontal: 4, fontSize: 16, fontWeight: '600' },
});
