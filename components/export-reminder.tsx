import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { ActionButton } from './action-button';
import { useExportStore } from './app-context';
import { RADIUS, SPACING, useTheme } from './theme';
import { Text } from './themed';

/**
 * An in-app banner reminding the user to export. It is only shown on screen: the app sends no
 * system notifications. Renders nothing when no reminder is due.
 */
export function ExportReminder({ onExport }: { onExport: () => void }) {
  const theme = useTheme();
  const reminder = useExportStore((state) => state.reminder);
  const refresh = useExportStore((state) => state.refresh);
  const dismiss = useExportStore((state) => state.dismiss);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (!reminder) return null;
  return (
    <View style={[styles.banner, { borderColor: theme.accent }]} accessibilityRole="alert">
      <Text style={styles.text}>{reminder}</Text>
      <View style={styles.actions}>
        <View style={styles.action}>
          <ActionButton label="Export now" onPress={onExport} />
        </View>
        <View style={styles.action}>
          <ActionButton label="Dismiss reminder" onPress={dismiss} variant="secondary" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
    padding: SPACING.md,
    borderWidth: 1,
    borderRadius: RADIUS.md,
  },
  text: { marginBottom: SPACING.sm },
  // The two actions share one row, so the banner is a message and one line of buttons.
  actions: { flexDirection: 'row', gap: SPACING.sm },
  action: { flex: 1 },
});
