import { StyleSheet, View } from 'react-native';

import { CATEGORIES, FORMALITIES, SEASONS, ITEM_STATUSES } from '@/domain/closet-types';
import type { ClosetFilters } from '@/domain/closet-filter';

import { ChipGroup } from './choice-chips';
import { TextField } from './text-field';

interface ClosetFilterBarProps {
  filters: ClosetFilters;
  colors: readonly string[];
  onChange: (patch: Partial<ClosetFilters>) => void;
}

/** Selecting the selected chip again clears that filter. No status chip means the default list. */
export function ClosetFilterBar({ filters, colors, onChange }: ClosetFilterBarProps) {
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
      <ChipGroup
        label="Filter by category"
        options={CATEGORIES}
        selected={filters.category ? [filters.category] : []}
        onToggle={(category) =>
          onChange({ category: filters.category === category ? null : category })
        }
      />
      <ChipGroup
        label="Filter by status"
        options={ITEM_STATUSES}
        selected={filters.status === 'default' ? [] : [filters.status]}
        onToggle={(status) => onChange({ status: filters.status === status ? 'default' : status })}
      />
      {colors.length > 0 ? (
        <ChipGroup
          label="Filter by color"
          options={colors}
          selected={filters.color ? [filters.color] : []}
          onToggle={(color) => onChange({ color: filters.color === color ? null : color })}
        />
      ) : null}
      <ChipGroup
        label="Filter by season"
        options={SEASONS}
        selected={filters.season ? [filters.season] : []}
        onToggle={(season) => onChange({ season: filters.season === season ? null : season })}
      />
      <ChipGroup
        label="Filter by formality"
        options={FORMALITIES}
        selected={filters.formality ? [filters.formality] : []}
        onToggle={(formality) =>
          onChange({ formality: filters.formality === formality ? null : formality })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingTop: 8 },
});
