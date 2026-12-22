import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { createTrackedRepositories } from '@/data';
import { loadDailyCap } from '@/data/ai-settings';
import { openExpoDatabase } from '@/data/expo-database';
import { migrate } from '@/data/migrations';
import { createWeatherStorage } from '@/data/weather-storage';
import { LOCAL_USER_ID } from '@/domain/user';
import { createExpoArchivePlatform } from '@/services/expo-export-platform';
import { createExportService } from '@/services/export-service';
import { createExportStore } from '@/state/export-store';
import { markExported } from '@/data/export-state';
import { makeExpoThumbnails } from '@/services/expo-perf-platform';
import { logPerf } from '@/services/perf-log';
import { PERF_DATABASE_NAME, perfSeedCount, seedForPerformance } from '@/services/perf-seed';
import { createExpoLocationPlatform } from '@/services/expo-location-platform';
import {
  createExpoAiKeyStore,
  createExpoNetworkStatus,
  createExpoPhotoReader,
} from '@/services/expo-ai-platform';
import { createGeminiProvider } from '@/services/gemini-provider';
import { applyNativeAppearance } from '@/services/native-appearance';
import { createAiService } from '@/services/ai-service';
import { createExpoPhotoPlatform } from '@/services/expo-photo-platform';
import { createOpenMeteoClient } from '@/services/open-meteo-client';
import { createPhotoService } from '@/services/photo-service';
import { createWeatherService } from '@/services/weather-service';
import { createAiStore } from '@/state/ai-store';
import { createAppearanceStore } from '@/state/appearance-store';
import { createClosetStore } from '@/state/closet-store';
import { createFeedbackStore } from '@/state/feedback-store';
import { createWeatherStore, weatherForSuggestions } from '@/state/weather-store';

import { AppServicesProvider, type AppServices } from './app-context';
import { loadFonts } from './fonts';
import { Backdrop } from './backdrop';
import { useTheme } from './theme';
import { Text } from './themed';

async function startApp(): Promise<AppServices> {
  logPerf('start_app');
  const fonts = loadFonts();
  // A run with EXPO_PUBLIC_PERF_SEED uses its own database file, so test items never mix with the
  // user's real closet.
  const seedTarget = perfSeedCount(process.env.EXPO_PUBLIC_PERF_SEED);
  const db = await openExpoDatabase(seedTarget > 0 ? PERF_DATABASE_NAME : undefined);
  await migrate(db);
  const repositories = createTrackedRepositories(db, () => new Date());
  // First, so that no main screen is drawn in the wrong appearance.
  const appearance = createAppearanceStore({
    settings: repositories.settings,
    apply: applyNativeAppearance,
  });
  await appearance.getState().load();
  if (seedTarget > 0) {
    const added = await seedForPerformance(
      { items: repositories.items, makeThumbnails: makeExpoThumbnails },
      seedTarget,
    );
    logPerf(`seeded ${added}`);
  }
  logPerf('db_ready');
  const photos = createPhotoService(createExpoPhotoPlatform());
  const closet = createClosetStore({ items: repositories.items, photos });
  await closet.getState().load();
  const weather = createWeatherStore(
    createWeatherService({
      client: createOpenMeteoClient(),
      location: createExpoLocationPlatform(),
      store: createWeatherStorage(repositories.weatherCache, repositories.settings),
      now: () => new Date(),
    }),
  );
  await weather.getState().load();
  const aiKeys = createExpoAiKeyStore();
  const aiService = createAiService({
    provider: createGeminiProvider(),
    keys: aiKeys,
    usage: repositories.aiUsage,
    photos: createExpoPhotoReader(),
    getDailyCap: () => loadDailyCap(repositories.settings),
    now: () => new Date(),
  });
  const ai = createAiStore({ keys: aiKeys, settings: repositories.settings });
  await ai.getState().load();
  const feedback = createFeedbackStore({
    outfits: repositories.outfits,
    ratings: repositories.ratings,
    items: repositories.items,
    settings: repositories.settings,
    closet,
    now: () => new Date(),
    getWeather: weatherForSuggestions(weather),
    ai: aiService,
  });
  await feedback.getState().load();
  await fonts;
  logPerf('services_ready');
  const exporter = createExportStore({
    service: createExportService({
      source: repositories,
      platform: createExpoArchivePlatform(),
      userId: LOCAL_USER_ID,
      now: () => new Date(),
      onExported: (startedAt) => markExported(repositories.settings, startedAt),
    }),
    settings: repositories.settings,
    getItemCount: () => closet.getState().items.length,
    now: () => new Date(),
  });
  return {
    closet,
    exporter,
    feedback,
    photos,
    weather,
    ai,
    aiService,
    appearance,
    network: createExpoNetworkStatus(),
  };
}

/** Opens the database, runs migrations and provides the app's services to the screens. */
export function AppProviders({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const [services, setServices] = useState<AppServices | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    startApp().then(setServices, (failure: unknown) =>
      setError(failure instanceof Error ? failure.message : String(failure)),
    );
  }, []);

  if (error) {
    return (
      <View style={styles.centered}>
        <Backdrop />
        <Text accessibilityRole="alert">Could not open your closet: {error}</Text>
      </View>
    );
  }
  if (!services) {
    return (
      <View style={styles.centered}>
        <Backdrop />
        <ActivityIndicator accessibilityLabel="Loading your closet" color={theme.accent} />
      </View>
    );
  }
  return <AppServicesProvider services={services}>{children}</AppServicesProvider>;
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
