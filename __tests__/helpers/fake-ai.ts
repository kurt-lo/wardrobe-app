import { createRepositories } from '@/data';
import { loadDailyCap } from '@/data/ai-settings';
import { migrate } from '@/data/migrations';
import type { RankingRequest } from '@/domain/ai-ranking';
import type { Item } from '@/domain/closet-types';
import type { SuggestedOutfit } from '@/domain/outfit-engine';
import type { AiCallOptions, AiProvider, PhotoPayload } from '@/services/ai-provider';
import {
  createAiService,
  type AiKeyStore,
  type AiServiceDeps,
  type PhotoReader,
} from '@/services/ai-service';

import { createTestContext, createTestDatabase } from './test-database';

export const SECRET_KEY = 'sk-test-SECRET-key-123';

export function makeItem(id: string, over: Partial<Item> = {}): Item {
  return {
    id,
    userId: 'local-user',
    name: `Secret name ${id}`,
    category: 'top',
    color: 'blue',
    seasons: ['summer'],
    tags: ['linen'],
    weatherTags: ['warm'],
    brand: `Secret brand ${id}`,
    size: 'M',
    formality: 'casual',
    status: 'active',
    notes: `Secret note ${id}`,
    photoPath: `file:///photos/${id}.jpg`,
    thumbnailPath: `file:///photos/${id}-t.jpg`,
    lastWornOn: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  };
}

export function makeOutfit(...ids: string[]): SuggestedOutfit {
  return {
    items: ids.map((id) => makeItem(id)),
    includesRecentlyWorn: false,
    key: [...ids].sort().join('|'),
    score: 1,
    breakdown: { formality: 0, weather: 0, color: 0, recentWear: 0, preference: 0 },
  };
}

export const THREE_OUTFITS = [
  makeOutfit('a1', 'a2'),
  makeOutfit('b1', 'b2'),
  makeOutfit('c1', 'c2'),
];

export type MockAiProvider = jest.Mocked<AiProvider>;

interface MockProviderOptions {
  /** The answer to ranking: a value, or a function of the request. */
  ranking?: unknown | ((request: RankingRequest) => unknown);
  analysis?: unknown;
  /** Milliseconds before answering. Uses timers, so tests can fake the clock. */
  delayMs?: number;
  /** Rejects every call with this error. */
  error?: Error;
}

/** A provider that never touches the network. It ignores the abort signal, like a slow one would. */
export function createMockAiProvider(options: MockProviderOptions = {}): MockAiProvider {
  const answer = <T>(value: T) =>
    new Promise<T>((resolve, reject) => {
      setTimeout(
        () => (options.error ? reject(options.error) : resolve(value)),
        options.delayMs ?? 0,
      );
    });
  return {
    rankOutfits: jest.fn(async (request: RankingRequest, _options: AiCallOptions) =>
      answer(
        typeof options.ranking === 'function'
          ? (options.ranking as (request: RankingRequest) => unknown)(request)
          : (options.ranking ?? { ranking: [{ outfit: '2', reason: 'Fits the weather.' }] }),
      ),
    ),
    analyzePhoto: jest.fn(async (_image: PhotoPayload, _options: AiCallOptions) =>
      answer(
        options.analysis ?? { category: 'outerwear', color: 'yellow', weatherTags: ['waterproof'] },
      ),
    ),
  };
}

export function createMemoryKeyStore(initial: string | null = SECRET_KEY): jest.Mocked<AiKeyStore> {
  let key = initial;
  return {
    get: jest.fn(async () => key),
    set: jest.fn(async (value: string) => {
      key = value;
    }),
    remove: jest.fn(async () => {
      key = null;
    }),
  };
}

export function createFakePhotoReader(): jest.Mocked<PhotoReader> {
  return { readBase64: jest.fn(async (_path: string) => 'BASE64PHOTO') };
}

/** The real AI service on an in-memory database, with the provider, key store and photos faked. */
export async function createTestAiService(
  options: {
    provider?: MockAiProvider;
    keys?: jest.Mocked<AiKeyStore>;
    photos?: jest.Mocked<PhotoReader>;
    now?: () => Date;
    overrides?: Partial<AiServiceDeps>;
  } = {},
) {
  const db = createTestDatabase();
  await migrate(db);
  const repositories = createRepositories(db, createTestContext(db));
  const provider = options.provider ?? createMockAiProvider();
  const keys = options.keys ?? createMemoryKeyStore();
  const photos = options.photos ?? createFakePhotoReader();
  const clock = { now: new Date(2026, 5, 15, 12, 0, 0) };
  const service = createAiService({
    provider,
    keys,
    photos,
    usage: repositories.aiUsage,
    getDailyCap: () => loadDailyCap(repositories.settings),
    now: options.now ?? (() => clock.now),
    ...options.overrides,
  });
  return { service, provider, keys, photos, repositories, db, clock };
}
