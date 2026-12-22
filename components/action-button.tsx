import { Pressable, StyleSheet } from 'react-native';

import { layerColor } from '@/domain/theme';

import { RADIUS, SPACING, useMinTarget, useTheme } from './theme';
import { Text } from './themed';

interface ActionButtonProps {
  label: string;
  /** What a screen reader says, when the visible label is short for its place on the screen. */
  accessibilityLabel?: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  /** Dimmed and ignores presses. Say why next to the button, not only by dimming it. */
  disabled?: boolean;
  /** For a button that opens or closes a panel: tells screen readers which it is now. */
  expanded?: boolean;
}

export function ActionButton({
  label,
  accessibilityLabel = label,
  onPress,
  variant = 'primary',
  disabled = false,
  expanded,
}: ActionButtonProps) {
  const theme = useTheme();
  const minTarget = useMinTarget();
  const fill = { primary: theme.accent, secondary: layerColor(theme.chip), danger: theme.danger }[
    variant
  ];
  const textColor =
    variant === 'danger' ? theme.onDanger : variant === 'primary' ? theme.onAccent : theme.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={expanded === undefined ? { disabled } : { disabled, expanded }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        { minHeight: minTarget, minWidth: minTarget, backgroundColor: fill },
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
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  text: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
  disabled: { opacity: 0.45 },
});
