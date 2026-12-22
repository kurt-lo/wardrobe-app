import { StyleSheet } from 'react-native';

import { ActionButton } from './action-button';
import { useExportStore } from './app-context';
import { SettingsSection } from './settings-section';
import { Text } from './themed';

export const EXPORT_NOTE =
  'Your data stays on this device and there is no cloud backup. The export is a zip file with your items, outfits, ratings and photos. It never includes your AI key.';

/** Settings section: take a copy of all data off the device. There is no import in v1. */
export function ExportSettings() {
  const status = useExportStore((state) => state.status);
  const message = useExportStore((state) => state.message);
  const exportNow = useExportStore((state) => state.exportNow);
  const exporting = status === 'exporting';

  return (
    <SettingsSection title="Export your data">
      <Text>{EXPORT_NOTE}</Text>
      <ActionButton
        label={exporting ? 'Exporting...' : 'Export'}
        onPress={exportNow}
        disabled={exporting}
      />
      {message ? (
        <Text accessibilityRole="alert" style={styles.note}>
          {message}
        </Text>
      ) : null}
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  note: { marginTop: 8, fontStyle: 'italic' },
});
