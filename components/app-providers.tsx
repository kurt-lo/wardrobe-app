import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { createRepositories } from '@/data';
import { openExpoDatabase } from '@/data/expo-database';
import { migrate } from '@/data/migrations';
import { createExpoPhotoPlatform } from '@/services/expo-photo-platform';
import { createPhotoService } from '@/services/photo-service';
import { createClosetStore } from '@/state/closet-store';
import { createFeedbackStore } from '@/state/feedback-store';

import { AppServicesProvider, type AppServices } from './app-context';

async function startApp(): Promise<AppServices> {
  const db = await openExpoDatabase();
  await migrate(db);
  const repositories = createRepositories(db);
  const photos = createPhotoService(createExpoPhotoPlatform());
  const closet = createClosetStore({ items: repositories.items, photos });
  await closet.getState().load();
  const feedback = createFeedbackStore({
    outfits: repositories.outfits,
    ratings: repositories.ratings,
    items: repositories.items,
    settings: repositories.settings,
    closet,
    now: () => new Date(),
    getWeather: async () => null, // the weather service arrives in a later task group
  });
  await feedback.getState().load();
  return { closet, feedback, photos };
}

/** Opens the database, runs migrations and provides the app's services to the screens. */
export function AppProviders({ children }: { children: ReactNode }) {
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
        <Text accessibilityRole="alert">Could not open your closet: {error}</Text>
      </View>
    );
  }
  if (!services) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator accessibilityLabel="Loading your closet" />
      </View>
    );
  }
  return <AppServicesProvider services={services}>{children}</AppServicesProvider>;
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
