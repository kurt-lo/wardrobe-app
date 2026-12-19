import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useMinTarget, useTheme } from './theme';
import { Text } from './themed';

interface TextFieldProps extends Omit<TextInputProps, 'onChangeText' | 'value'> {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
}

export function TextField({ label, value, onChangeText, error, style, ...rest }: TextFieldProps) {
  const theme = useTheme();
  const minTarget = useMinTarget();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        // A stable id for end-to-end flows, which cannot tell a field from its visible label.
        testID={`field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={theme.border}
        style={[
          styles.input,
          {
            minHeight: minTarget,
            color: theme.text,
            borderColor: error ? theme.dangerText : theme.border,
          },
          style,
        ]}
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
  field: { marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: {
    borderWidth: 1,
    paddingVertical: 8,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  error: { marginTop: 4 },
});
