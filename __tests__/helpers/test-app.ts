import { createRepositories, type Repositories } from '@/data';
import { migrate } from '@/data/migrations';
import type { AppServices } from '@/components/app-context';
import type { PhotoResult, PhotoService } from '@/services/photo-service';
import { createClosetStore } from '@/state/closet-store';
import { createFeedbackStore } from '@/state/feedback-store';
import type { Weather } from '@/domain/weather-rules';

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

/** The real repositories on an in-memory database, with the photo service replaced by a fake. */
export interface TestAppOptions {
  /** The current date for the app. Defaults to a fixed local date. */
  now?: Date;
  weather?: Weather | null;
}

export const TEST_NOW = new Date(2026, 5, 15, 12, 0, 0);

export async function createTestApp(
  photos: FakePhotos = createFakePhotos(),
  options: TestAppOptions = {},
) {
  const db = createTestDatabase();
  await migrate(db);
  const { newId, now } = createTestContext(db);
  const repositories: Repositories = createRepositories(db, { newId, now });
  const closet = createClosetStore({ items: repositories.items, photos });
  await closet.getState().load();
  const clock = { now: options.now ?? TEST_NOW };
  const weather = { current: options.weather ?? null };
  const feedback = createFeedbackStore({
    outfits: repositories.outfits,
    ratings: repositories.ratings,
    items: repositories.items,
    settings: repositories.settings,
    closet,
    now: () => clock.now,
    getWeather: async () => weather.current,
  });
  await feedback.getState().load();
  const services: AppServices = { closet, feedback, photos };
  return { services, closet, feedback, photos, repositories, clock, weather };
}
