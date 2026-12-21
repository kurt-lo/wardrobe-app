import { useEffect, useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { distinctColors, filterItems } from '@/domain/closet-filter';
import { logPerf } from '@/services/perf-log';

import { ActionButton } from './action-button';
import { useClosetStore } from './app-context';
import { ClosetFilterBar } from './closet-filter-bar';
import { ClosetItemCard } from './closet-item-card';
import { Text } from './themed';

interface ClosetListProps {
  onAdd: () => void;
  onOpen: (id: string) => void;
}

/** Works entirely from the on-device database, so it needs no network. */
export function ClosetList({ onAdd, onOpen }: ClosetListProps) {
  const items = useClosetStore((state) => state.items);
  const filters = useClosetStore((state) => state.filters);
  const setFilters = useClosetStore((state) => state.setFilters);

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

  const visible = useMemo(() => filterItems(items, filters), [items, filters]);
  const colors = useMemo(() => distinctColors(items), [items]);

  return (
    <FlatList
      data={visible}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ClosetItemCard item={item} onPress={onOpen} />}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <View style={styles.add}>
            <ActionButton label="Add item" onPress={onAdd} />
          </View>
          <ClosetFilterBar filters={filters} colors={colors} onChange={setFilters} />
        </View>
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
  add: { paddingHorizontal: 16, paddingTop: 16 },
  empty: { padding: 24, textAlign: 'center' },
});
