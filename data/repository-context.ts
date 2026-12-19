import { randomUUID } from 'expo-crypto';

import { LOCAL_USER_ID } from '@/domain/user';

import type { Database } from './database';

/** Everything a repository needs. `newId` and `now` are injectable so tests are deterministic. */
export interface RepositoryContext {
  db: Database;
  newId: () => string;
  now: () => string;
  userId: string;
}

export function createRepositoryContext(
  db: Database,
  overrides: Partial<Omit<RepositoryContext, 'db'>> = {},
): RepositoryContext {
  return {
    db,
    newId: randomUUID,
    now: () => new Date().toISOString(),
    userId: LOCAL_USER_ID,
    ...overrides,
  };
}

export function parseJsonArray<T>(text: string): T[] {
  return JSON.parse(text) as T[];
}
