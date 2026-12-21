import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { countActiveFilters, type ClosetFilters } from '@/domain/closet-filter';

import { ActionButton } from './action-button';
import { ClosetFilterPanel } from './closet-filter-panel';
import { SPACING } from './theme';
import { TextField } from './text-field';

interface ClosetFilterBarProps {
  filters: ClosetFilters;
  colors: readonly string[];
  onChange: (patch: Partial<ClosetFilters>) => void;
  onClear: () => void;
  onAdd: () => void;
}

/**
 * Search stays visible. The filters sit behind one button that shows how many are active, so the
 * list starts right below this bar. Add item sits next to it.
 */
export function ClosetFilterBar({
  filters,
  colors,
  onChange,
  onClear,
  onAdd,
}: ClosetFilterBarProps) {
  const [open, setOpen] = useState(false);
  const active = countActiveFilters(filters);
  return (
    <View style={styles.container}>
      <TextField
        label="Search closet"
        value={filters.query}
        onChangeText={(query) => onChange({ query })}
        placeholder="Name, brand or tag"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />
      <View style={styles.row}>
        <View style={styles.cell}>
          <ActionButton
            label={active > 0 ? `Filters (${active})` : 'Filters'}
            variant="secondary"
            expanded={open}
            onPress={() => setOpen((value) => !value)}
          />
        </View>
        <View style={styles.cell}>
          <ActionButton label="Add item" onPress={onAdd} />
        </View>
      </View>
      {open ? (
        <ClosetFilterPanel
          filters={filters}
          colors={colors}
          onChange={onChange}
          onClear={onClear}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
  row: { flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.sm },
  cell: { flex: 1 },
});
