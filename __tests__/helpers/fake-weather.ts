import { createRepositories } from '@/data';
import { migrate } from '@/data/migrations';
import { createWeatherStorage } from '@/data/weather-storage';
import type { City, GeoPoint } from '@/domain/city';
import type { Weather } from '@/domain/weather-rules';
import type { LocationPlatform, WeatherClient } from '@/services/weather-service';

import { createTestContext, createTestDatabase } from './test-database';

export const BERLIN: City = {
  name: 'Berlin',
  region: 'Berlin',
  country: 'Germany',
  latitude: 52.52,
  longitude: 13.405,
};
export const PARIS: City = {
  name: 'Paris',
  region: 'Île-de-France',
  country: 'France',
  latitude: 48.8566,
  longitude: 2.3522,
};
export const DEVICE_POSITION: GeoPoint = { latitude: 40.7128, longitude: -74.006 };
export const MILD: Weather = { temperatureC: 14, rainProbability: 20 };

export type FakeWeatherClient = jest.Mocked<WeatherClient>;
export type FakeLocation = jest.Mocked<LocationPlatform>;

/** A weather client that never touches the network. `fetchCurrent` rejects when `online` is false. */
export function createFakeWeatherClient(
  options: { weather?: Weather; online?: boolean; cities?: City[] } = {},
): FakeWeatherClient & { online: boolean } {
  const client = {
    online: options.online ?? true,
    fetchCurrent: jest.fn(async (_point: GeoPoint) => {
      if (!client.online) throw new Error('offline');
      return options.weather ?? MILD;
    }),
    searchCities: jest.fn(async (_query: string) => {
      if (!client.online) throw new Error('offline');
      return options.cities ?? [BERLIN, PARIS];
    }),
  };
  return client;
}

/** A location platform with scripted permission and position. */
export function createFakeLocation(
  options: { granted?: boolean; position?: GeoPoint | null } = {},
): FakeLocation & { granted: boolean } {
  const location: FakeLocation & { granted: boolean } = {
    granted: options.granted ?? true,
    requestPermission: jest.fn(async () => location.granted),
    getCurrentPosition: jest.fn(async () =>
      options.position === undefined ? DEVICE_POSITION : options.position,
    ),
  };
  return location;
}

/** The real weather store (cache and settings) on an in-memory database. */
export async function createTestWeatherStore() {
  const db = createTestDatabase();
  await migrate(db);
  const repositories = createRepositories(db, createTestContext(db));
  return {
    db,
    repositories,
    store: createWeatherStorage(repositories.weatherCache, repositories.settings),
  };
}
