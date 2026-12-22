import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { OutfitItem } from '@/domain/closet-types';

import { useClosetStore } from './app-context';
import { Card } from './card';
import { hasOutfitPicture, OutfitPicture, type PictureItem } from './outfit-picture';
import { ONE_COLUMN_FONT_SCALE, SPACING } from './theme';

interface SavedOutfitCardProps {
  label: string;
  items: readonly OutfitItem[];
  children: ReactNode;
}

/** A row in Favorites or History: the outfit's picture beside its text, or above large text. */
export function SavedOutfitCard({ label, items, children }: SavedOutfitCardProps) {
  const closet = useClosetStore((state) => state.items);
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= ONE_COLUMN_FONT_SCALE;

  // Saved outfits keep names only. Photos come from the closet, so a deleted item shows its name.
  const pictured = items.map((item, index): PictureItem => {
    const current = closet.find(({ id }) => id === item.itemId);
    return {
      id: item.itemId ?? `deleted-${index}`,
      name: item.name,
      category: item.category,
      photoPath: current?.photoPath ?? null,
      thumbnailPath: current?.thumbnailPath ?? null,
    };
  });

  return (
    <Card style={styles.card} accessibilityLabel={label}>
      <View style={stacked ? styles.stacked : styles.row}>
        {hasOutfitPicture(pictured) ? (
          <View style={stacked ? null : styles.picture}>
            <OutfitPicture items={pictured} small />
          </View>
        ) : null}
        <View style={stacked ? null : styles.text}>{children}</View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: SPACING.lg, marginBottom: SPACING.sm },
  row: { flexDirection: 'row', gap: SPACING.md },
  stacked: { gap: SPACING.md },
  picture: { width: '42%' },
  text: { flex: 1 },
});
