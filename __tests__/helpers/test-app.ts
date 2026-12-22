import { createTrackedRepositories, type Repositories } from '@/data';
import { markExported } from '@/data/export-state';
import { createExportService } from '@/services/export-service';
import { createExportStore } from '@/state/export-store';
import { createFakeArchivePlatform } from './fake-export';
import { migrate } from '@/data/migrations';
import { createWeatherStorage } from '@/data/weather-storage';
import type { AppServices } from '@/components/app-context';
import type { GeoPoint } from '@/domain/city';
import type { PhotoResult, PhotoService } from '@/services/photo-service';
import { createWeatherService } from '@/services/weather-service';
import { createClosetStore } from '@/state/closet-store';
import { createFeedbackStore } from '@/state/feedback-store';
import { createWeatherStore, weatherForSuggestions } from '@/state/weather-store';
import type { Weather } from '@/domain/weather-rules';

import { loadDailyCap } from '@/data/ai-settings';
import { createAiService } from '@/services/ai-service';
import type { NetworkStatus } from '@/services/expo-ai-platform';
import { createAiStore } from '@/state/ai-store';
import { createAppearanceStore } from '@/state/appearance-store';
import type { AppearanceMode } from '@/domain/appearance';

import {
  createFakePhotoReader,
  createMemoryKeyStore,
  createMockAiProvider,
  type MockAiProvider,
} from './fake-ai';
import { createFakeLocation, createFakeWeatherClient } from './fake-weather';
import { createTestContext, createTestDatabase } from './test-database';

export type FakePhotos = jest.Mocked<PhotoService>;

export function createFakePhotos(result?: PhotoResult): FakePhotos {
  const ok: PhotoResult = {
    status: 'ok',
    photoPath: 'file:///photos/new.jpg',
    thumbnailPath: 'file:///photos/new-thumb.jpg',
  };
  return {
    takePhoto: jest.fn(async () => result ?? ok),
    choosePhoto: jest.fn(async () => result ?? ok),
    deletePhotos: jest.fn(async (_paths: readonly (string | null)[]) => undefined),
  };
}

/**
 * The real repositories on an in-memory database and the real weather service, with the photo
 * service, the weather source and the device location replaced by fakes.
 */
export interface TestAppOptions {
  /** The current date for the app. Defaults to a fixed local date. */
  now?: Date;
  /** The weather the fake source returns. Without it the fake source is offline. */
  weather?: Weather | null;
  /** Whether the fake device grants location permission. Defaults to true. */
  locationGranted?: boolean;
  /** The fake device position, or null when none can be found. */
  position?: GeoPoint | null;
  /** The AI key in the fake secure storage. Defaults to none, so AI is off. */
  aiKey?: string | null;
  /** The fake AI provider. */
  aiProvider?: MockAiProvider;
  /** Whether the fake device is online for features that check the network. Defaults to true. */
  online?: boolean;
  /** Stands in for the native light or dark override. Does nothing by default. */
  applyAppearance?: (mode: AppearanceMode) => void;
  /** Options for the fake export platform: photo files and whether sharing works. */
  exportPlatform?: Parameters<typeof createFakeArchivePlatform>[0];
}

export const TEST_NOW = new Date(2026, 5, 15, 12, 0, 0);

export async function createTestApp(
  photos: FakePhotos = createFakePhotos(),
  options: TestAppOptions = {},
) {
  const db = createTestDatabase();
  await migrate(db);
  const { newId, now } = createTestContext(db);
  const clock = { now: options.now ?? TEST_NOW };
  const repositories: Repositories = createTrackedRepositories(db, () => clock.now, {
    newId,
    now,
  });
  const closet = createClosetStore({ items: repositories.items, photos });
  await closet.getState().load();

  const weatherClient = createFakeWeatherClient({
    weather: options.weather ?? undefined,
    online: options.weather != null,
  });
  const location = createFakeLocation({
    granted: options.locationGranted,
    position: options.position,
  });
  const weatherService = createWeatherService({
    client: weatherClient,
    location,
    store: createWeatherStorage(repositories.weatherCache, repositories.settings),
    now: () => clock.now,
  });
  const weather = createWeatherStore(weatherService);

  const aiProvider = options.aiProvider ?? createMockAiProvider();
  const aiKeys = createMemoryKeyStore(options.aiKey ?? null);
  const aiPhotos = createFakePhotoReader();
  const aiService = createAiService({
    provider: aiProvider,
    keys: aiKeys,
    photos: aiPhotos,
    usage: repositories.aiUsage,
    getDailyCap: () => loadDailyCap(repositories.settings),
    now: () => clock.now,
  });
  const ai = createAiStore({ keys: aiKeys, settings: repositories.settings });
  await ai.getState().load();
  const listeners = new Set<(online: boolean) => void>();
  const network: NetworkStatus & { online: boolean; setOnline(online: boolean): void } = {
    online: options.online ?? true,
    isOnline: async () => network.online,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setOnline(online) {
      network.online = online;
      listeners.forEach((listener) => listener(online));
    },
  };

  const feedback = createFeedbackStore({
    outfits: repositories.outfits,
    ratings: repositories.ratings,
    items: repositories.items,
    settings: repositories.settings,
    closet,
    now: () => clock.now,
    getWeather: weatherForSuggestions(weather),
    ai: aiService,
  });
  await feedback.getState().load();
  const exportPlatform = createFakeArchivePlatform(options.exportPlatform);
  const exporter = createExportStore({
    service: createExportService({
      source: repositories,
      platform: exportPlatform,
      userId: 'local-user',
      now: () => clock.now,
      onExported: (startedAt) => markExported(repositories.settings, startedAt),
    }),
    settings: repositories.settings,
    getItemCount: () => closet.getState().items.length,
    now: () => clock.now,
  });
  const appearance = createAppearanceStore({
    settings: repositories.settings,
    apply: options.applyAppearance ?? (() => undefined),
  });
  await appearance.getState().load();
  const services: AppServices = {
    closet,
    exporter,
    feedback,
    photos,
    weather,
    ai,
    aiService,
    appearance,
    network,
  };
  return {
    services,
    appearance,
    closet,
    feedback,
    photos,
    weather,
    weatherClient,
    location,
    ai,
    aiService,
    aiProvider,
    aiKeys,
    aiPhotos,
    network,
    exporter,
    exportPlatform,
    repositories,
    clock,
  };
}

export type TestApp = Awaited<ReturnType<typeof createTestApp>>;
