import { APPEARANCE_MODES } from '@/domain/appearance';

import { useAppearanceStore } from './app-context';
import { ChipGroup } from './choice-chips';
import { SettingsSection } from './settings-section';
import { Text } from './themed';

/** Settings section: follow the device's light or dark setting, or always use one of them. */
export function AppearanceSettings() {
  const mode = useAppearanceStore((state) => state.mode);
  const setMode = useAppearanceStore((state) => state.setMode);
  return (
    <SettingsSection title="Appearance">
      <ChipGroup
        label="Light or dark"
        options={APPEARANCE_MODES}
        selected={[mode]}
        onToggle={setMode}
      />
      <Text>System follows your device.</Text>
    </SettingsSection>
  );
}
