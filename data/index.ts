import type { Database } from './database';
import { ItemRepository } from './item-repository';
import { OutfitRepository } from './outfit-repository';
import { RatingRepository } from './rating-repository';
import { createRepositoryContext, type RepositoryContext } from './repository-context';
import { SettingsRepository } from './settings-repository';

export interface Repositories {
  items: ItemRepository;
  outfits: OutfitRepository;
  ratings: RatingRepository;
  settings: SettingsRepository;
}

export function createRepositories(
  db: Database,
  overrides?: Partial<Omit<RepositoryContext, 'db'>>,
): Repositories {
  const ctx = createRepositoryContext(db, overrides);
  return {
    items: new ItemRepository(ctx),
    outfits: new OutfitRepository(ctx),
    ratings: new RatingRepository(ctx),
    settings: new SettingsRepository(ctx),
  };
}
