import { createRepositories } from '@/data';
import { migrate } from '@/data/migrations';
import { WeatherCacheRepository } from '@/data/weather-cache-repository';
import { createWeatherStorage } from '@/data/weather-storage';
import type { City } from '@/domain/city';
import { LOCAL_USER_ID } from '@/domain/user';

import { createTestContext, createTestDatabase } from '../helpers/test-database';

const berlin: City = {
  name: 'Berlin',
  region: 'Berlin',
  country: 'Germany',
  latitude: 52.52,
  longitude: 13.405,
};
const paris: City = {
  name: 'Paris',
  region: 'Île-de-France',
  country: 'France',
  latitude: 48.85,
  longitude: 2.35,
};

async function setup() {
  const db = createTestDatabase();
  await migrate(db);
  const repositories = createRepositories(db, createTestContext(db));
  const store = createWeatherStorage(repositories.weatherCache, repositories.settings);
  return { db, repositories, store };
}

describe('weather cache repository', () => {
  it('keeps the last successful result with its time, per location', async () => {
    const { repositories } = await setup();
    const cache = repositories.weatherCache;

    await cache.save('52.52,13.40', {
      weather: { temperatureC: 14.5, rainProbability: 20 },
      fetchedAt: '2026-06-15T10:00:00.000Z',
    });
    await cache.save('48.85,2.35', {
      weather: { temperatureC: 20, rainProbability: 0 },
      fetchedAt: '2026-06-15T11:00:00.000Z',
    });

    expect(await cache.get('52.52,13.40')).toEqual({
      weather: { temperatureC: 14.5, rainProbability: 20 },
      fetchedAt: '2026-06-15T10:00:00.000Z',
    });
    expect((await cache.get('48.85,2.35'))?.weather.temperatureC).toBe(20);
    expect(await cache.get('0.00,0.00')).toBeNull();
  });

  it('replaces the earlier result for the same location instead of adding a row', async () => {
    const { db, repositories } = await setup();
    const cache = repositories.weatherCache;
    const at = (fetchedAt: string, temperatureC: number) =>
      cache.save('52.52,13.40', { weather: { temperatureC, rainProbability: 10 }, fetchedAt });

    await at('2026-06-15T10:00:00.000Z', 10);
    await at('2026-06-15T12:00:00.000Z', 16);

    expect(await cache.get('52.52,13.40')).toEqual({
      weather: { temperatureC: 16, rainProbability: 10 },
      fetchedAt: '2026-06-15T12:00:00.000Z',
    });
    const rows = await db.all('SELECT user_id FROM weather_cache');
    expect(rows).toHaveLength(1);
  });

  it('stores the owner on the row and reads only its own rows', async () => {
    const { db } = await setup();
    const mine = new WeatherCacheRepository({ ...createTestContext(db), userId: 'me' });
    const other = new WeatherCacheRepository({ ...createTestContext(db), userId: 'other' });
    await mine.save('k', {
      weather: { temperatureC: 1, rainProbability: 1 },
      fetchedAt: '2026-06-15T10:00:00.000Z',
    });

    expect(await other.get('k')).toBeNull();
    expect(await db.all('SELECT user_id FROM weather_cache')).toEqual([{ user_id: 'me' }]);
  });

  it('treats a damaged stored result as missing', async () => {
    const { db, repositories } = await setup();
    await db.run(
      `INSERT INTO weather_cache (id, user_id, location_key, payload, fetched_at)
       VALUES ('x', ?, 'bad-json', '{oops', '2026-06-15T10:00:00.000Z'),
              ('y', ?, 'bad-shape', '{"temperatureC":"hot"}', '2026-06-15T10:00:00.000Z')`,
      [LOCAL_USER_ID, LOCAL_USER_ID],
    );
    expect(await repositories.weatherCache.get('bad-json')).toBeNull();
    expect(await repositories.weatherCache.get('bad-shape')).toBeNull();
  });
});

describe('weather storage', () => {
  it('Change city: remembers the chosen city and replaces it when another is chosen', async () => {
    const { store } = await setup();
    expect(await store.loadCity()).toBeNull();

    await store.saveCity(berlin);
    expect(await store.loadCity()).toEqual(berlin);

    await store.saveCity(paris);
    expect(await store.loadCity()).toEqual(paris);
  });

  it('forgets the city when asked to use the device location again', async () => {
    const { store } = await setup();
    await store.saveCity(berlin);
    await store.saveCity(null);
    expect(await store.loadCity()).toBeNull();
  });

  it('keeps the chosen city across restarts of the app', async () => {
    const { db, store } = await setup();
    await store.saveCity(berlin);

    const restarted = createRepositories(db, createTestContext(db));
    const reopened = createWeatherStorage(restarted.weatherCache, restarted.settings);
    expect(await reopened.loadCity()).toEqual(berlin);
  });

  it('ignores a damaged saved city', async () => {
    const { repositories, store } = await setup();
    await repositories.settings.set('weather_city', '{not json');
    expect(await store.loadCity()).toBeNull();
    await repositories.settings.set('weather_city', JSON.stringify({ name: 'Berlin' }));
    expect(await store.loadCity()).toBeNull();
  });

  it('saves and loads cached weather through the same store', async () => {
    const { store } = await setup();
    const cached = {
      weather: { temperatureC: 9, rainProbability: 60 },
      fetchedAt: '2026-06-15T10:00:00.000Z',
    };
    await store.saveCached('52.52,13.40', cached);
    expect(await store.loadCached('52.52,13.40')).toEqual(cached);
  });
});
