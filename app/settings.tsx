import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AiSettings } from '@/components/ai-settings';
import { AppearanceSettings } from '@/components/appearance-settings';
import { Backdrop } from '@/components/backdrop';
import { ExportSettings } from '@/components/export-settings';
import { ScreenHeader } from '@/components/screen-header';
import { SPACING } from '@/components/theme';
import { WeatherSettings } from '@/components/weather-settings';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <>
      <Backdrop />
      <ScreenHeader title="Settings" onBack={() => router.back()} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + SPACING.lg }}
      >
        <AppearanceSettings />
        <WeatherSettings />
        <AiSettings />
        <ExportSettings />
      </ScrollView>
    </>
  );
}
