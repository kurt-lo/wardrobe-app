import { ScrollView, StyleSheet, View } from 'react-native';

import { OCCASIONS } from '@/domain/formality';
import { currentOutfit } from '@/state/feedback-store';

import { ActionButton } from './action-button';
import { useFeedbackStore } from './app-context';
import { ChipGroup } from './choice-chips';
import { labelOf } from './labels';
import { WeatherStatus } from './weather-status';
import { SPACING, useTheme } from './theme';
import { Text } from './themed';

export function OutfitSuggestion() {
  const theme = useTheme();
  const occasion = useFeedbackStore((state) => state.occasion);
  const result = useFeedbackStore((state) => state.result);
  const shown = useFeedbackStore(currentOutfit);
  const notice = useFeedbackStore((state) => state.notice);
  const aiStatus = useFeedbackStore((state) => state.aiStatus);
  const aiNotice = useFeedbackStore((state) => state.aiNotice);
  const aiReasons = useFeedbackStore((state) => state.aiReasons);
  const setOccasion = useFeedbackStore((state) => state.setOccasion);
  const suggest = useFeedbackStore((state) => state.suggest);
  const saveFavorite = useFeedbackStore((state) => state.saveFavorite);
  const logWorn = useFeedbackStore((state) => state.logWorn);
  const reject = useFeedbackStore((state) => state.reject);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <ChipGroup
        label="Occasion"
        options={OCCASIONS}
        selected={occasion ? [occasion] : []}
        onToggle={(value) => setOccasion(occasion === value ? null : value)}
      />
      <ActionButton label="Suggest outfit" onPress={suggest} />
      <WeatherStatus onCityChosen={suggest} />
      {aiStatus === 'ranking' ? (
        <Text style={styles.note}>Asking AI to rank these outfits...</Text>
      ) : null}
      {aiNotice ? (
        <Text accessibilityRole="alert" style={styles.note}>
          {aiNotice}
        </Text>
      ) : null}

      {result === null ? (
        <Text style={styles.hint}>Choose an occasion if you like, then ask for an outfit.</Text>
      ) : null}

      {result?.kind === 'no_valid_outfit' ? (
        <Text accessibilityRole="alert" style={[styles.problem, { color: theme.dangerText }]}>
          {result.message}
        </Text>
      ) : null}

      {result?.kind === 'ok' && shown ? (
        <View accessibilityLabel="Suggested outfit" style={styles.outfit}>
          {shown.items.map((item) => (
            <Text key={item.id} style={styles.item}>
              {item.name} · {labelOf(item.category)} · {item.color}
            </Text>
          ))}
          {aiReasons[shown.key] ? (
            <Text style={styles.note}>{`AI note: ${aiReasons[shown.key]}`}</Text>
          ) : null}
          {shown.includesRecentlyWorn ? (
            <Text style={styles.note}>Includes something you wore recently.</Text>
          ) : null}
          <View style={styles.actions}>
            <ActionButton label="Save to favorites" onPress={saveFavorite} variant="secondary" />
            <ActionButton label="Log as worn today" onPress={logWorn} variant="secondary" />
            <ActionButton label="Reject" onPress={reject} variant="secondary" />
          </View>
        </View>
      ) : null}

      {notice ? (
        <Text accessibilityRole="alert" style={styles.note}>
          {notice}
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: SPACING.lg },
  hint: { marginTop: SPACING.md },
  problem: { marginTop: SPACING.md, fontWeight: '600' },
  outfit: { marginTop: SPACING.lg },
  item: { fontSize: 16, marginBottom: 6 },
  note: { marginTop: 6, fontStyle: 'italic' },
  actions: { marginTop: SPACING.md },
});
