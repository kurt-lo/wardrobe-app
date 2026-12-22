import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from './icon-button';
import { SPACING, useTheme } from './theme';
import { Text } from './themed';

interface ScreenHeaderProps {
  title: string;
  /** Set on screens above the tabs: shows a Back button instead of the Settings gear. */
  onBack?: () => void;
}

/** The title row of a screen, below the status bar. The main screens open Settings from here. */
export function ScreenHeader({ title, onBack }: ScreenHeaderProps) {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + SPACING.sm }]}>
      {onBack ? <IconButton icon="back" label="Back" onPress={onBack} /> : null}
      <Text
        accessibilityRole="header"
        variant="display"
        style={[styles.title, { color: theme.accent }]}
      >
        {title}
      </Text>
      {onBack ? null : (
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  title: { flex: 1, fontSize: 32, fontWeight: '600' },
});
