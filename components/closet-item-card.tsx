import { Image, Pressable, StyleSheet, View } from 'react-native';

import type { Item } from '@/domain/closet-types';

import { labelOf } from './labels';
import { RADIUS, SPACING, useMinTarget, useTheme } from './theme';
import { Text } from './themed';

interface ClosetItemCardProps {
  item: Item;
  onPress: (id: string) => void;
}

/** Spoken label: name, category, color and, when not active, the status. */
export function itemAccessibilityLabel(item: Item): string {
  const parts = [item.name, labelOf(item.category), item.color];
  if (item.status !== 'active') parts.push(labelOf(item.status));
  return parts.join(', ');
}

export function ClosetItemCard({ item, onPress }: ClosetItemCardProps) {
  const theme = useTheme();
  const minTarget = useMinTarget();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={itemAccessibilityLabel(item)}
      onPress={() => onPress(item.id)}
      style={[styles.card, { minHeight: Math.max(72, minTarget) }]}
    >
      {item.thumbnailPath ? (
        // Lists load the 300 px thumbnail, never the full photo.
        <Image
          testID={`thumbnail-${item.id}`}
          source={{ uri: item.thumbnailPath }}
          style={styles.thumbnail}
          accessible={false}
        />
      ) : (
        <View style={[styles.thumbnail, { backgroundColor: theme.surface }]} />
      )}
      <View style={styles.text}>
        <Text style={styles.name}>{item.name}</Text>
        <Text>
          {labelOf(item.category)} · {item.color}
        </Text>
        {/* Status is spelled out, so it is not conveyed by color alone. */}
        {item.status !== 'active' ? (
          <Text style={[styles.status, { color: theme.warningText }]}>{labelOf(item.status)}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  thumbnail: { width: 56, height: 56, borderRadius: RADIUS.md },
  text: { marginLeft: SPACING.md, flex: 1 },
  name: { fontSize: 16, fontWeight: '600' },
  status: { fontWeight: '600' },
});
