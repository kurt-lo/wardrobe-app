import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { layerColor } from '@/domain/theme';

import { labelOf } from './labels';
import { RADIUS, SPACING, useMinTarget, useTheme } from './theme';
import { Text } from './themed';

interface ChipGroupProps<T extends string> {
  /** Names the group for screen readers and is shown above the chips. */
  label: string;
  options: readonly T[];
  selected: readonly T[];
  onToggle: (value: T) => void;
  /** Shown below the group, for example a validation message. */
  error?: string;
}

export function ChipGroup<T extends string>({
  label,
  options,
  selected,
  onToggle,
  error,
}: ChipGroupProps<T>) {
  const theme = useTheme();
  const minTarget = useMinTarget();
  return (
    <View style={styles.group} accessibilityLabel={label}>
      <Text style={styles.label}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
      >
        {options.map((option) => {
          const isSelected = selected.includes(option);
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityLabel={labelOf(option)}
              accessibilityState={{ selected: isSelected }}
              onPress={() => onToggle(option)}
              style={[
                styles.chip,
                {
                  minHeight: minTarget,
                  minWidth: minTarget,
                  borderColor: theme.border,
                  backgroundColor: layerColor(theme.chip),
                },
                isSelected && { backgroundColor: theme.accent, borderColor: theme.accent },
              ]}
            >
              {/* The check mark means selection is not conveyed by color alone. */}
              <Text
                style={[
                  styles.chipText,
                  isSelected && { color: theme.onAccent, fontWeight: '600' },
                ]}
              >
                {isSelected ? '✓ ' : ''}
                {labelOf(option)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {error ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: theme.dangerText }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: SPACING.md },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginRight: SPACING.sm,
  },
  chipText: { fontSize: 15 },
  error: { marginTop: 4 },
});
