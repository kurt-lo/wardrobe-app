import { useEffect, useMemo, type ReactNode } from 'react';
import { FlatList, StyleSheet } from 'react-native';

import { distinctColors, filterItems } from '@/domain/closet-filter';
import { logPerf } from '@/services/perf-log';

import { useClosetStore } from './app-context';
import { useBarClearance } from './bar-clearance';
import { ClosetFilterBar } from './closet-filter-bar';
import { ClosetItemCard } from './closet-item-card';
import { SPACING } from './theme';
import { Text } from './themed';

interface ClosetListProps {
  /** Shown above the search, and scrolls away with the list instead of staying pinned. */
  banner?: ReactNode;
  onOpen: (id: string) => void;
}

/** Works entirely from the on-device database, so it needs no network. */
export function ClosetList({ banner, onOpen }: ClosetListProps) {
  const items = useClosetStore((state) => state.items);
  const filters = useClosetStore((state) => state.filters);
  const setFilters = useClosetStore((state) => state.setFilters);
  const resetFilters = useClosetStore((state) => state.resetFilters);

  // The closet counts as ready once its first screen of items has been drawn: two frames after mount.
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => logPerf('closet_ready'));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);

  const clearance = useBarClearance();
  const visible = useMemo(() => filterItems(items, filters), [items, filters]);
  const colors = useMemo(() => distinctColors(items), [items]);

  return (
    <FlatList
      data={visible}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ClosetItemCard item={item} onPress={onOpen} />}
      keyboardShouldPersistTaps="handled"
      testID="closet-list"
      contentContainerStyle={{ paddingBottom: clearance }}
      ListHeaderComponent={
        <>
          {banner}
          <ClosetFilterBar
            filters={filters}
            colors={colors}
            onChange={setFilters}
            onClear={resetFilters}
          />
        </>
      }
      ListEmptyComponent={
        <Text style={styles.empty}>
          {items.length === 0 ? 'Your closet is empty. Add your first item.' : 'No items match.'}
        </Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  empty: { padding: SPACING.xl, textAlign: 'center' },
});
