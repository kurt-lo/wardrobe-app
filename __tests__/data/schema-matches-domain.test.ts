import { createRepositories } from '@/data';
import { migrate } from '@/data/migrations';
import { CATEGORIES, FORMALITIES, ITEM_STATUSES, RATING_VALUES } from '@/domain/closet-types';

import { createTestContext, createTestDatabase } from '../helpers/test-database';

describe('schema CHECK constraints match the domain vocabulary', () => {
  async function repos() {
    const db = createTestDatabase();
    await migrate(db);
    const { newId, now } = createTestContext(db);
    return createRepositories(db, { newId, now });
  }

  it.each(CATEGORIES)('accepts category %s', async (category) => {
    const { items } = await repos();
    await expect(items.create({ name: 'x', category, color: 'red' })).resolves.toBeDefined();
  });

  it.each(ITEM_STATUSES)('accepts status %s', async (status) => {
    const { items } = await repos();
    await expect(
      items.create({ name: 'x', category: 'top', color: 'red', status }),
    ).resolves.toBeDefined();
  });

  it.each(FORMALITIES)('accepts formality %s', async (formality) => {
    const { items } = await repos();
    await expect(
      items.create({ name: 'x', category: 'top', color: 'red', formality }),
    ).resolves.toBeDefined();
  });

  it.each(RATING_VALUES)('accepts rating value %s', async (value) => {
    const { ratings } = await repos();
    await expect(
      ratings.create({
        value,
        itemIds: [],
        context: { temperatureC: null, rainProbability: null, occasion: null },
        ratedOn: '2026-01-01',
      }),
    ).resolves.toBeDefined();
  });
});
