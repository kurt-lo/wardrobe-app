import { createRepositories } from '@/data';
import { migrate } from '@/data/migrations';
import {
  COLD_THRESHOLD_KEY,
  HOT_THRESHOLD_KEY,
  loadThresholds,
  resetThresholds,
  saveThresholds,
} from '@/data/threshold-settings';
import { DEFAULT_THRESHOLDS } from '@/domain/threshold-settings';

import { basicCloset, idsOf, makeItem, suggestOk } from '../helpers/engine-fixtures';
import { createTestContext, createTestDatabase } from '../helpers/test-database';

async function createSettings() {
  const db = createTestDatabase();
  await migrate(db);
  const { newId, now } = createTestContext(db);
  return createRepositories(db, { newId, now }).settings;
}

describe('Configurable temperature thresholds', () => {
  it('start at 10 °C and 25 °C when nothing is saved', async () => {
    expect(await loadThresholds(await createSettings())).toEqual({ coldMaxC: 10, hotMinC: 25 });
  });

  it('Change cold threshold: with cold set to 15 °C and 14 °C outside, every outfit includes outerwear', async () => {
    const settings = await createSettings();
    expect(await saveThresholds(settings, 15, 25)).toMatchObject({ valid: true });
    const thresholds = await loadThresholds(settings);
    const closet = [...basicCloset(), makeItem({ id: 'jacket-1', category: 'outerwear' })];

    const { outfits } = suggestOk(closet, {
      weather: { temperatureC: 14, rainProbability: 0 },
      thresholds,
    });

    expect(outfits.length).toBeGreaterThan(0);
    for (const outfit of outfits) expect(idsOf(outfit.items)).toContain('jacket-1');
  });

  it('Change cold threshold: with the default 10 °C the same 14 °C day does not require outerwear', async () => {
    const closet = [...basicCloset(), makeItem({ id: 'jacket-1', category: 'outerwear' })];

    const { outfits } = suggestOk(closet, {
      weather: { temperatureC: 14, rainProbability: 0 },
      thresholds: await loadThresholds(await createSettings()),
    });

    expect(outfits.some((outfit) => !idsOf(outfit.items).includes('jacket-1'))).toBe(true);
  });

  it('stores the thresholds in °C', async () => {
    const settings = await createSettings();
    await saveThresholds(settings, 15, 28);
    expect(await settings.get(COLD_THRESHOLD_KEY)).toBe('15');
    expect(await settings.get(HOT_THRESHOLD_KEY)).toBe('28');
  });

  it.each([
    ['equal to', 25, 25],
    ['above', 30, 25],
  ])(
    'Invalid thresholds: a cold threshold %s the hot threshold is rejected and the previous values remain',
    async (_, cold, hot) => {
      const settings = await createSettings();
      await saveThresholds(settings, 12, 27);

      const result = await saveThresholds(settings, cold, hot);

      expect(result.valid).toBe(false);
      expect(result).toHaveProperty('reason');
      expect(await loadThresholds(settings)).toEqual({ coldMaxC: 12, hotMinC: 27 });
    },
  );

  it('Reset: the cold and hot thresholds return to 10 °C and 25 °C', async () => {
    const settings = await createSettings();
    await saveThresholds(settings, 15, 28);

    const result = await resetThresholds(settings);

    expect(result).toEqual(DEFAULT_THRESHOLDS);
    expect(await loadThresholds(settings)).toEqual({ coldMaxC: 10, hotMinC: 25 });
    expect(await settings.get(COLD_THRESHOLD_KEY)).toBeNull();
  });

  it('falls back to the defaults for saved values that are damaged or no longer valid', async () => {
    const settings = await createSettings();
    await settings.set(COLD_THRESHOLD_KEY, 'abc');
    expect(await loadThresholds(settings)).toEqual(DEFAULT_THRESHOLDS);

    await settings.set(COLD_THRESHOLD_KEY, '30');
    await settings.set(HOT_THRESHOLD_KEY, '20');
    expect(await loadThresholds(settings)).toEqual(DEFAULT_THRESHOLDS);
  });

  it('keeps one saved value and defaults the other, as long as the pair is valid', async () => {
    const settings = await createSettings();
    await settings.set(COLD_THRESHOLD_KEY, '5');
    expect(await loadThresholds(settings)).toEqual({ coldMaxC: 5, hotMinC: 25 });
  });
});
