import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import {
  CATEGORIES,
  COMMON_COLORS,
  FORMALITIES,
  ITEM_STATUSES,
  SEASONS,
  WEATHER_TAGS,
} from '@/domain/closet-types';
import { toggleInList, type ItemFormValues, type RequiredField } from '@/domain/item-form';

import { ActionButton } from './action-button';
import { ChipGroup } from './choice-chips';
import { PhotoField } from './photo-field';
import { TextField } from './text-field';
import { SPACING, useReducedMotion } from './theme';

interface ItemFormProps {
  values: ItemFormValues;
  onChange: (patch: Partial<ItemFormValues>) => void;
  onSubmit: () => void;
  /** Required fields to flag, in form order. Each failed save passes a new array. */
  missing: readonly RequiredField[];
  photoMessage: string | null;
  onTakePhoto: () => void;
  onChoosePhoto: () => void;
  onRemovePhoto: () => void;
  submitLabel: string;
  /** Extra actions for the photo, shown under it. */
  photoActions?: ReactNode;
}

interface RequiredFieldAreaProps {
  field: RequiredField;
  onTop: (field: RequiredField, top: number) => void;
  children: ReactNode;
}

/** Reports where a required field sits in the form, so a failed save can scroll to it. */
function RequiredFieldArea({ field, onTop, children }: RequiredFieldAreaProps) {
  return (
    <View
      testID={`required-${field}`}
      onLayout={(event) => onTop(field, event.nativeEvent.layout.y)}
    >
      {children}
    </View>
  );
}

export function ItemForm({
  values,
  onChange,
  onSubmit,
  missing,
  photoMessage,
  onTakePhoto,
  onChoosePhoto,
  onRemovePhoto,
  submitLabel,
  photoActions,
}: ItemFormProps) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const fieldTops = useRef<Partial<Record<RequiredField, number>>>({});
  const reducedMotion = useReducedMotion();

  // The save button is far below the required fields, so a failed save would otherwise look like
  // nothing happened.
  useEffect(() => {
    if (missing.length === 0) return;
    scroll.current?.scrollTo({ y: fieldTops.current[missing[0]] ?? 0, animated: !reducedMotion });
  }, [missing, reducedMotion]);

  const rememberTop = (field: RequiredField, top: number) => {
    fieldTops.current[field] = top;
  };

  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <PhotoField
        thumbnailPath={values.thumbnailPath}
        onTake={onTakePhoto}
        onChoose={onChoosePhoto}
        onRemove={onRemovePhoto}
        message={photoMessage}
      />
      {photoActions}

      <RequiredFieldArea field="name" onTop={rememberTop}>
        <TextField
          label="Name"
          value={values.name}
          onChangeText={(name) => onChange({ name })}
          error={missing.includes('name') ? 'Name is required' : undefined}
        />
      </RequiredFieldArea>

      <RequiredFieldArea field="category" onTop={rememberTop}>
        <ChipGroup
          label="Category"
          options={CATEGORIES}
          selected={values.category ? [values.category] : []}
          onToggle={(category) => onChange({ category })}
          error={missing.includes('category') ? 'Category is required' : undefined}
        />
      </RequiredFieldArea>

      <RequiredFieldArea field="color" onTop={rememberTop}>
        <TextField
          label="Color"
          value={values.color}
          onChangeText={(color) => onChange({ color })}
          autoCapitalize="none"
          error={missing.includes('color') ? 'Color is required' : undefined}
        />
      </RequiredFieldArea>
      <ChipGroup
        label="Common colors"
        options={COMMON_COLORS}
        selected={COMMON_COLORS.filter((color) => color === values.color.trim().toLowerCase())}
        onToggle={(color) => onChange({ color })}
      />

      <ChipGroup
        label="Season"
        options={SEASONS}
        selected={values.seasons}
        onToggle={(season) => onChange({ seasons: toggleInList(values.seasons, season) })}
      />

      <TextField
        label="Tags"
        value={values.tagsText}
        onChangeText={(tagsText) => onChange({ tagsText })}
        placeholder="Separate with commas"
      />

      <ChipGroup
        label="Weather tags"
        options={WEATHER_TAGS}
        selected={values.weatherTags}
        onToggle={(tag) => onChange({ weatherTags: toggleInList(values.weatherTags, tag) })}
      />

      <TextField label="Brand" value={values.brand} onChangeText={(brand) => onChange({ brand })} />
      <TextField label="Size" value={values.size} onChangeText={(size) => onChange({ size })} />

      <ChipGroup
        label="Formality"
        options={FORMALITIES}
        selected={values.formality ? [values.formality] : []}
        onToggle={(formality) =>
          onChange({ formality: values.formality === formality ? null : formality })
        }
      />

      <ChipGroup
        label="Status"
        options={ITEM_STATUSES}
        selected={[values.status]}
        onToggle={(status) => onChange({ status })}
      />

      <TextField
        label="Notes"
        value={values.notes}
        onChangeText={(notes) => onChange({ notes })}
        multiline
      />

      <ActionButton label={submitLabel} onPress={onSubmit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg },
});
