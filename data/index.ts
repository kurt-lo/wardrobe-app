import { AiUsageRepository } from './ai-usage-repository';
import { trackChanges } from './change-tracking';
import { markChanged } from './export-state';
import type { Database } from './database';
import { ItemRepository } from './item-repository';
import { OutfitRepository } from './outfit-repository';
import { RatingRepository } from './rating-repository';
import { createRepositoryContext, type RepositoryContext } from './repository-context';
import { SettingsRepository } from './settings-repository';
import { WeatherCacheRepository } from './weather-cache-repository';

export interface Repositories {
  aiUsage: AiUsageRepository;
  items: ItemRepository;
  outfits: OutfitRepository;
  ratings: RatingRepository;
  settings: SettingsRepository;
  weatherCache: WeatherCacheRepository;
}

export function createRepositories(
  db: Database,
  overrides?: Partial<Omit<RepositoryContext, 'db'>>,
): Repositories {
  const ctx = createRepositoryContext(db, overrides);
  return {
    aiUsage: new AiUsageRepository(ctx),
    items: new ItemRepository(ctx),
    outfits: new OutfitRepository(ctx),
    ratings: new RatingRepository(ctx),
    settings: new SettingsRepository(ctx),
    weatherCache: new WeatherCacheRepository(ctx),
  };
}

/**
 * The repositories the app uses. Every change to an item, outfit or rating is noted, so the export
 * reminder can tell whether anything changed since the last export. `now` supplies the time noted.
 */
export function createTrackedRepositories(
  db: Database,
  now: () => Date,
  overrides?: Partial<Omit<RepositoryContext, 'db'>>,
): Repositories {
  const { settings } = createRepositories(db, overrides);
  return createRepositories(
    trackChanges(db, () => markChanged(settings, now())),
    overrides,
  );
}
