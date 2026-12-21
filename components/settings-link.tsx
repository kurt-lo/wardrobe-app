import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { SPACING, useMinTarget, useTheme } from './theme';
import { Text } from './themed';

/** The header control that opens Settings. Settings is not a tab because it is rarely needed. */
export function SettingsLink() {
  const router = useRouter();
  const theme = useTheme();
  const minTarget = useMinTarget();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Settings"
      onPress={() => router.push('/settings')}
      style={[styles.link, { minHeight: minTarget, minWidth: minTarget }]}
    >
      <Text style={[styles.text, { color: theme.accent }]}>Settings</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.md },
  text: { fontSize: 16, fontWeight: '600' },
});
