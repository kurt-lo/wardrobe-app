import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import type { Item } from '@/domain/closet-types';
import { outfitPictureLayout } from '@/domain/outfit-picture';
import { layerColor } from '@/domain/theme';

import { RADIUS, SPACING, useTheme } from './theme';
import { Text } from './themed';

/** What the picture needs to know about an item. */
export type PictureItem = Pick<Item, 'id' | 'name' | 'category' | 'photoPath' | 'thumbnailPath'>;

const photoOf = (item: PictureItem, small = false): string | null =>
  small ? (item.thumbnailPath ?? item.photoPath) : (item.photoPath ?? item.thumbnailPath);

const GRID_ASPECT_RATIO = 0.75;

function PictureTile({ item, small }: { item: PictureItem; small: boolean }) {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);
  const uri = photoOf(item, small);
  return (
    <View style={[styles.tile, { backgroundColor: layerColor(theme.tile) }]}>
      {uri !== null && !failed ? (
        <Image
          testID={`outfit-photo-${item.id}`}
          source={{ uri }}
          resizeMode="cover"
          accessible={false}
          onError={() => setFailed(true)}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <Text style={small ? styles.smallName : styles.name}>{item.name}</Text>
      )}
    </View>
  );
}

export const hasOutfitPicture = (items: readonly PictureItem[]): boolean =>
  items.some((item) => photoOf(item) !== null);

/** The outfit's photos arranged as one picture. Shows nothing when no item has a photo. */
export function OutfitPicture({
  items,
  small = false,
}: {
  items: readonly PictureItem[];
  /** In a grid: loads the small photos, and every picture has the same shape so rows line up. */
  small?: boolean;
}) {
  if (!small && !hasOutfitPicture(items)) return null;
  const { aspectRatio, columns } = outfitPictureLayout(items);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Outfit picture: ${items.map((item) => item.name).join(', ')}`}
      style={[styles.picture, { aspectRatio: small ? GRID_ASPECT_RATIO : aspectRatio }]}
    >
      {columns.map((column) => (
        <View key={column.items[0].id} style={[styles.column, { flex: column.weight }]}>
          {column.items.map((item) => (
            // Keyed by photo as well, so a new photo is tried again after a failed one.
            <PictureTile key={`${item.id}|${photoOf(item, small)}`} item={item} small={small} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  picture: {
    width: '100%',
    flexDirection: 'row',
    gap: 2,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  column: { gap: 2 },
  tile: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  smallName: { padding: 4, fontSize: 12, textAlign: 'center' },
  name: { padding: SPACING.sm, textAlign: 'center' },
});
