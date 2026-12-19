import { Image, StyleSheet, Text, View } from 'react-native';

import { ActionButton } from './action-button';

interface PhotoFieldProps {
  thumbnailPath: string | null;
  onTake: () => void;
  onChoose: () => void;
  onRemove: () => void;
  /** For example the camera-permission message. */
  message?: string | null;
}

export function PhotoField({
  thumbnailPath,
  onTake,
  onChoose,
  onRemove,
  message,
}: PhotoFieldProps) {
  return (
    <View style={styles.container}>
      {thumbnailPath ? (
        <Image
          source={{ uri: thumbnailPath }}
          accessibilityLabel="Item photo"
          style={styles.preview}
        />
      ) : (
        <View style={styles.placeholder}>
          <Text>No photo</Text>
        </View>
      )}
      <ActionButton label="Take photo" onPress={onTake} variant="secondary" />
      <ActionButton label="Choose from library" onPress={onChoose} variant="secondary" />
      {thumbnailPath ? (
        <ActionButton label="Remove photo" onPress={onRemove} variant="secondary" />
      ) : null}
      {message ? <Text accessibilityRole="alert">{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 12 },
  preview: { width: 160, height: 160, borderRadius: 8, marginBottom: 8, alignSelf: 'center' },
  placeholder: {
    width: 160,
    height: 160,
    borderRadius: 8,
    marginBottom: 8,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e8e8e8',
  },
});
