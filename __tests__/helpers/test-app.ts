import { createRepositories, type Repositories } from '@/data';
import { migrate } from '@/data/migrations';
import type { AppServices } from '@/components/app-context';
import type { PhotoResult, PhotoService } from '@/services/photo-service';
import { createClosetStore } from '@/state/closet-store';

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
export async function createTestApp(photos: FakePhotos = createFakePhotos()) {
  const db = createTestDatabase();
  await migrate(db);
  const { newId, now } = createTestContext(db);
  const repositories: Repositories = createRepositories(db, { newId, now });
  const closet = createClosetStore({ items: repositories.items, photos });
  await closet.getState().load();
  const services: AppServices = { closet, photos };
  return { services, closet, photos, repositories };
}
