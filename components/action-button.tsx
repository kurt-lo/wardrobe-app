import { Pressable, StyleSheet } from 'react-native';
import { useMinTarget, useTheme } from './theme';
import { Text } from './themed';

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  /** Dimmed and ignores presses. Say why next to the button, not only by dimming it. */
  disabled?: boolean;
  /** For a button that opens or closes a panel: tells screen readers which it is now. */
  expanded?: boolean;
}

export function ActionButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  expanded,
}: ActionButtonProps) {
  const theme = useTheme();
  const minTarget = useMinTarget();
  const filled = variant !== 'secondary';
  const fill = variant === 'danger' ? theme.danger : theme.accent;
  const textColor =
    variant === 'danger' ? theme.onDanger : variant === 'primary' ? theme.onAccent : theme.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={expanded === undefined ? { disabled } : { disabled, expanded }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        { minHeight: minTarget, minWidth: minTarget },
        filled ? { backgroundColor: fill } : { borderWidth: 1, borderColor: theme.accent },
        disabled ? styles.disabled : null,
      ]}
    >
      <Text style={[styles.text, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The button grows with the text, so a large system text size wraps instead of clipping.
  button: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  text: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
  disabled: { opacity: 0.45 },
});
