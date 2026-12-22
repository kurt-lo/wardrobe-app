import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { layerColor } from '@/domain/theme';

import { Icon, type IconName } from './icon';
import { RADIUS, SPACING, useMinTarget, useTheme } from './theme';
import { Text } from './themed';

interface IconButtonProps {
  icon: IconName;
  /** Says what the button does. Required, because there is no visible text. */
  label: string;
  onPress: () => void;
  /** `primary` is filled with the accent color. */
  variant?: 'primary' | 'plain';
  /** A short text next to the icon, such as a count. Put its meaning in `label` too. */
  badge?: string;
  /** For a button that opens or closes a panel: tells screen readers which it is now. */
  expanded?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** A round button with an icon. */
export function IconButton({
  icon,
  label,
  onPress,
  variant = 'plain',
  badge,
  expanded,
  style,
}: IconButtonProps) {
  const theme = useTheme();
  const minTarget = useMinTarget();
  const primary = variant === 'primary';
  const color = primary ? theme.onAccent : theme.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={onPress}
      style={[
        styles.button,
        {
          minHeight: minTarget,
          minWidth: minTarget,
          backgroundColor: primary ? theme.accent : layerColor(theme.chip),
        },
        style,
      ]}
    >
      <Icon name={icon} color={color} />
      {badge ? <Text style={[styles.badge, { color }]}>{badge}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
  },
  badge: { fontSize: 16, fontWeight: '700' },
});
