import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { labelOf } from './labels';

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
              style={[styles.chip, isSelected && styles.chipSelected]}
            >
              {/* The check mark means selection is not conveyed by color alone. */}
              <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                {isSelected ? '✓ ' : ''}
                {labelOf(option)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  chip: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#767676',
    marginRight: 8,
  },
  chipSelected: { backgroundColor: '#1f3a5f', borderColor: '#1f3a5f' },
  chipText: { fontSize: 15, color: '#1a1a1a' },
  chipTextSelected: { color: '#ffffff', fontWeight: '600' },
  error: { color: '#b00020', marginTop: 4 },
});
