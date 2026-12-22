import { useRouter } from 'expo-router';
import { TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { layerColor } from '@/domain/theme';

import { GlassSurface, type BlurTarget } from './glass-surface';
import { Icon, type IconName } from './icon';
import { IconButton } from './icon-button';
import { RADIUS, SPACING, useMinTarget, useTheme } from './theme';
import { Text } from './themed';

export interface BarTab {
  /** The trigger name in the tab layout. */
  name: string;
  label: string;
  icon: IconName;
}

/** One tab. `TabTrigger` passes in the press handlers and whether it is the current tab. */
function BarTabButton({
  tab,
  isFocused = false,
  onPress,
  onLongPress,
}: { tab: BarTab } & TabTriggerSlotProps) {
  const theme = useTheme();
  const minTarget = useMinTarget();
  const color = isFocused ? theme.onBarActive : theme.text;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: isFocused }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[
        styles.tab,
        { minHeight: minTarget, minWidth: minTarget + SPACING.sm },
        isFocused ? [styles.current, { backgroundColor: theme.barActive }] : null,
      ]}
    >
      <Icon name={tab.icon} color={color} />
      {/* The name marks the current tab, so it is not shown by color alone. */}
      {isFocused ? (
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          style={[styles.label, { color }]}
        >
          {tab.label}
        </Text>
      ) : null}
    </Pressable>
  );
}

function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return open;
}

interface FloatingBarProps {
  tabs: readonly BarTab[];
  blurTarget: BlurTarget;
  /** Reports how much of the screen's bottom the bar covers. */
  onClearanceChange: (clearance: number) => void;
}

/** The tabs and the Add item button, floating over the screen. Hidden while the keyboard is open. */
export function FloatingBar({ tabs, blurTarget, onClearanceChange }: FloatingBarProps) {
  const theme = useTheme();
  const router = useRouter();
  const minTarget = useMinTarget();
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardOpen();
  const bottom = Math.max(insets.bottom, SPACING.sm) + SPACING.sm;
  const shadow = { boxShadow: `0 8px 24px ${layerColor(theme.shadow)}` };
  if (keyboardOpen) return null;
  return (
    <View
      testID="floating-bar"
      pointerEvents="box-none"
      onLayout={(event) => onClearanceChange(event.nativeEvent.layout.height + bottom + SPACING.lg)}
      style={[styles.bar, { bottom }]}
    >
      <View style={[styles.pill, shadow]}>
        <GlassSurface blurTarget={blurTarget} style={styles.pillContent}>
          <View accessibilityRole="tablist" style={styles.tabs}>
            {tabs.map((tab) => (
              <TabTrigger key={tab.name} name={tab.name} asChild>
                <BarTabButton tab={tab} />
              </TabTrigger>
            ))}
          </View>
        </GlassSurface>
      </View>
      <IconButton
        icon="add"
        label="Add item"
        variant="primary"
        onPress={() => router.push('/item/new')}
        style={[{ minHeight: minTarget + SPACING.md, minWidth: minTarget + SPACING.md }, shadow]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  pill: { flexShrink: 1, borderRadius: RADIUS.pill },
  pillContent: { borderRadius: RADIUS.pill },
  tabs: { flexDirection: 'row', padding: SPACING.xs + 2 },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.pill,
  },
  current: { flexShrink: 1, paddingHorizontal: SPACING.lg },
  label: { flexShrink: 1, fontSize: 16, fontWeight: '700' },
});
