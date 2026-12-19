import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { ActionButton } from './action-button';
import { useExportStore } from './app-context';
import { useTheme } from './theme';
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
      <ActionButton label="Export now" onPress={onExport} />
      <ActionButton label="Dismiss reminder" onPress={dismiss} variant="secondary" />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { margin: 16, marginBottom: 0, padding: 12, borderWidth: 1, borderRadius: 8 },
  text: { marginBottom: 8 },
});
