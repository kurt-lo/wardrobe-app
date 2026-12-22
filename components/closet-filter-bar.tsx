import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { countActiveFilters, type ClosetFilters } from '@/domain/closet-filter';

import { ClosetFilterPanel } from './closet-filter-panel';
import { IconButton } from './icon-button';
import { SPACING } from './theme';
import { TextField } from './text-field';

interface ClosetFilterBarProps {
  filters: ClosetFilters;
  colors: readonly string[];
  onChange: (patch: Partial<ClosetFilters>) => void;
  onClear: () => void;
}

/**
 * Search stays visible. The filters sit behind one button that shows how many are active, so the
 * list starts right below this bar.
 */
export function ClosetFilterBar({ filters, colors, onChange, onClear }: ClosetFilterBarProps) {
  const [open, setOpen] = useState(false);
  const active = countActiveFilters(filters);
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.search}>
          <TextField
            label="Search closet"
            hideLabel
            value={filters.query}
            onChangeText={(query) => onChange({ query })}
            placeholder="Search name, brand or tag"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
        </View>
        <IconButton
          icon="filters"
          label={active > 0 ? `Filters (${active})` : 'Filters'}
          badge={active > 0 ? String(active) : undefined}
          expanded={open}
          onPress={() => setOpen((value) => !value)}
        />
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  search: { flex: 1 },
});
