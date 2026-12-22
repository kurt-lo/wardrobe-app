import { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { applySuggestionToForm } from '@/domain/photo-analysis';
import {
  EMPTY_ITEM_FORM,
  itemToFormValues,
  type ItemFormValues,
  type RequiredField,
} from '@/domain/item-form';
import type { PhotoResult } from '@/services/photo-service';

import { ActionButton } from './action-button';
import { AnalyzePhoto } from './analyze-photo';
import { useClosetStore, usePhotos } from './app-context';
import { ItemForm } from './item-form';
import { SPACING } from './theme';
import { Text } from './themed';

interface ItemEditorProps {
  /** Edits this item; omit to add a new one. */
  itemId?: string;
  /** Called after save, delete or cancel. */
  onDone: () => void;
}

export const CAMERA_DENIED_MESSAGE =
  'Camera access was denied. You can still choose a photo from your library or save the item without a photo.';

export function ItemEditor({ itemId, onDone }: ItemEditorProps) {
  const photos = usePhotos();
  const insets = useSafeAreaInsets();
  const existing = useClosetStore((state) => state.items.find((item) => item.id === itemId));
  const saveItem = useClosetStore((state) => state.saveItem);
  const deleteItem = useClosetStore((state) => state.deleteItem);

  const [values, setValues] = useState<ItemFormValues>(
    existing ? itemToFormValues(existing) : EMPTY_ITEM_FORM,
  );
  const [missing, setMissing] = useState<RequiredField[]>([]);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);

  // Photos picked in this editor that are not saved yet; removed again if the edit is abandoned.
  const unsavedPhotos = useRef<string[]>([]);
  const saved = useRef(false);

  useEffect(
    () => () => {
      if (!saved.current && unsavedPhotos.current.length > 0) {
        void photos.deletePhotos(unsavedPhotos.current);
      }
    },
    [photos],
  );

  if (itemId !== undefined && !existing) {
    return (
      <View style={styles.missing}>
        <Text>This item no longer exists.</Text>
        <ActionButton label="Back to closet" onPress={onDone} variant="secondary" />
      </View>
    );
  }

  const update = (patch: Partial<ItemFormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  /** Drops a photo chosen earlier in this editor before it is replaced or removed. */
  const discardUnsavedPhoto = async () => {
    const [photoPath, thumbnailPath] = [values.photoPath, values.thumbnailPath];
    if (photoPath && unsavedPhotos.current.includes(photoPath)) {
      await photos.deletePhotos([photoPath, thumbnailPath]);
      unsavedPhotos.current = unsavedPhotos.current.filter(
        (path) => path !== photoPath && path !== thumbnailPath,
      );
    }
  };

  const applyPhoto = async (result: PhotoResult) => {
    if (result.status === 'permission_denied') {
      setPhotoMessage(CAMERA_DENIED_MESSAGE);
      return;
    }
    setPhotoMessage(null);
    if (result.status === 'cancelled') return;
    await discardUnsavedPhoto();
    unsavedPhotos.current.push(result.photoPath, result.thumbnailPath);
    update({ photoPath: result.photoPath, thumbnailPath: result.thumbnailPath });
  };

  const removePhoto = async () => {
    setPhotoMessage(null);
    await discardUnsavedPhoto();
    update({ photoPath: null, thumbnailPath: null });
  };

  const submit = async () => {
    const result = await saveItem(values, itemId);
    if (!result.ok) {
      setMissing(result.missing);
      return;
    }
    saved.current = true;
    onDone();
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert(
      'Delete item?',
      `${existing.name} and its photo will be removed from this device.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteItem(existing.id);
            onDone();
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <ItemForm
        values={values}
        onChange={(patch) => {
          update(patch);
          setMissing([]);
        }}
        onSubmit={submit}
        missing={missing}
        photoMessage={photoMessage}
        onTakePhoto={async () => applyPhoto(await photos.takePhoto())}
        onChoosePhoto={async () => applyPhoto(await photos.choosePhoto())}
        onRemovePhoto={removePhoto}
        submitLabel={existing ? 'Save changes' : 'Save item'}
        photoActions={
          <AnalyzePhoto
            photoPath={values.photoPath}
            onSuggestion={(suggestion) => {
              setValues((current) => applySuggestionToForm(current, suggestion));
              setMissing([]);
            }}
          />
        }
      />
      <View style={[styles.actions, { paddingBottom: insets.bottom + SPACING.sm }]}>
        <ActionButton label="Cancel" onPress={onDone} variant="secondary" />
        {existing ? (
          <ActionButton label="Delete item" onPress={confirmDelete} variant="danger" />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  actions: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
