import { StyleSheet, View } from 'react-native';

import type { ClosetFilters } from '@/domain/closet-filter';
import { CATEGORIES, FORMALITIES, ITEM_STATUSES, SEASONS } from '@/domain/closet-types';

import { ActionButton } from './action-button';
import { ChipGroup } from './choice-chips';
import { SPACING } from './theme';

interface ClosetFilterPanelProps {
  filters: ClosetFilters;
  colors: readonly string[];
  onChange: (patch: Partial<ClosetFilters>) => void;
  onClear: () => void;
}

/**
 * The filter groups, shown when the Filters button is open. Selecting the selected chip again
 * clears that filter. No status chip means the default list.
 */
export function ClosetFilterPanel({ filters, colors, onChange, onClear }: ClosetFilterPanelProps) {
  return (
    <View style={styles.panel}>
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
      <ActionButton label="Clear filters" variant="secondary" onPress={onClear} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { marginTop: SPACING.xs },
});
