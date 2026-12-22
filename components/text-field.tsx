import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { layerColor } from '@/domain/theme';

import { withFont } from './fonts';
import { RADIUS, SPACING, useMinTarget, useTheme } from './theme';
import { Text } from './themed';

interface TextFieldProps extends Omit<TextInputProps, 'onChangeText' | 'value'> {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  /** Leaves out the visible label, for a field whose placeholder says the same. */
  hideLabel?: boolean;
}

export function TextField({
  label,
  value,
  onChangeText,
  error,
  hideLabel = false,
  style,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const minTarget = useMinTarget();
  return (
    <View style={hideLabel ? null : styles.field}>
      {hideLabel ? null : <Text style={styles.label}>{label}</Text>}
      <TextInput
        accessibilityLabel={label}
        // A stable id for end-to-end flows, which cannot tell a field from its visible label.
        testID={`field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={theme.mutedText}
        style={withFont('body', [
          styles.input,
          {
            minHeight: minTarget,
            color: theme.text,
            backgroundColor: layerColor(theme.card),
            borderColor: error ? theme.dangerText : theme.border,
          },
          style,
        ])}
        {...rest}
      />
      {error ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: theme.dangerText }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: SPACING.md },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: {
    borderWidth: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    fontSize: 16,
  },
  error: { marginTop: 4 },
});
