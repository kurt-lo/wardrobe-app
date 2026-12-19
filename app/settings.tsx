import { ScrollView } from 'react-native';

import { AiSettings } from '@/components/ai-settings';
import { ExportSettings } from '@/components/export-settings';
import { WeatherSettings } from '@/components/weather-settings';

export default function SettingsScreen() {
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <WeatherSettings />
      <AiSettings />
      <ExportSettings />
    </ScrollView>
  );
}
