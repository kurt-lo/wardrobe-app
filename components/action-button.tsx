import { Pressable, StyleSheet, Text } from 'react-native';

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
}

export function ActionButton({ label, onPress, variant = 'primary' }: ActionButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.button, variantStyles[variant]]}
    >
      <Text
        style={[styles.text, variant === 'primary' || variant === 'danger' ? styles.light : null]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  text: { fontSize: 16, fontWeight: '600', color: '#1f3a5f' },
  light: { color: '#ffffff' },
});

const variantStyles = StyleSheet.create({
  primary: { backgroundColor: '#1f3a5f' },
  secondary: { borderWidth: 1, borderColor: '#1f3a5f' },
  danger: { backgroundColor: '#b00020' },
});
