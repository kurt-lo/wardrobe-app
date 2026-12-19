import { locationKey, type City, type GeoPoint } from '@/domain/city';
import type { Weather } from '@/domain/weather-rules';
import {
  cacheAgeMinutes,
  isCacheUsable,
  type CachedWeather,
  type WeatherOutcome,
} from '@/domain/weather-status';

/** The online weather source. Rejects when the device is offline or the source fails. */
export interface WeatherClient {
  /** Takes coordinates only, so nothing else can leave the device with the request. */
  fetchCurrent(point: GeoPoint): Promise<Weather>;
  /** Takes the search text only. */
  searchCities(query: string): Promise<City[]>;
}

/** The device location. Implemented with `expo-location` in the app. */
export interface LocationPlatform {
  /** True when the user grants (or has already granted) access to the device location. */
  requestPermission(): Promise<boolean>;
  /** Null when no position could be found. */
  getCurrentPosition(): Promise<GeoPoint | null>;
}

/** What is remembered between runs. Implemented on SQLite in `data/`. */
export interface WeatherStorage {
  loadCached(locationKey: string): Promise<CachedWeather | null>;
  saveCached(locationKey: string, cached: CachedWeather): Promise<void>;
  loadCity(): Promise<City | null>;
  /** Null forgets the city, so the device location is used again. */
  saveCity(city: City | null): Promise<void>;
}

export type CitySearchResult = { status: 'ok'; cities: City[] } | { status: 'failed' };

export interface WeatherService {
  /** Current weather for the chosen city, else the device location; saved weather when offline. */
  getWeather(): Promise<WeatherOutcome>;
  searchCities(query: string): Promise<CitySearchResult>;
  getCity(): Promise<City | null>;
  chooseCity(city: City): Promise<void>;
  /** Forgets the chosen city and lets the next request ask for location permission again. */
  selectDeviceLocation(): Promise<void>;
}

export interface WeatherServiceDeps {
  client: WeatherClient;
  location: LocationPlatform;
  store: WeatherStorage;
  /** Injected so tests control the date. */
  now: () => Date;
}

/** Open-Meteo rejects shorter searches, and one letter matches far too much to be useful. */
const MIN_SEARCH_LENGTH = 2;

export function createWeatherService(deps: WeatherServiceDeps): WeatherService {
  const { client, location, store, now } = deps;
  // After a refusal the user is sent to the city search; asking again on every request would nag.
  let permissionRefused = false;

  /** Where to get weather for: the chosen city, else the device position, else nowhere. */
  async function locate(): Promise<GeoPoint | null> {
    const city = await store.loadCity();
    if (city) return { latitude: city.latitude, longitude: city.longitude };
    if (permissionRefused) return null;
    if (!(await location.requestPermission())) {
      permissionRefused = true;
      return null;
    }
    const position = await location.getCurrentPosition();
    return position && { latitude: position.latitude, longitude: position.longitude };
  }

  async function savedWeather(key: string): Promise<WeatherOutcome> {
    const cached = await store.loadCached(key);
    if (cached === null) return { status: 'unavailable', reason: 'no_connection' };
    const ageMinutes = cacheAgeMinutes(cached.fetchedAt, now());
    if (!isCacheUsable(ageMinutes)) return { status: 'unavailable', reason: 'stale_cache' };
    return { status: 'ok', weather: cached.weather, source: 'cache', ageMinutes };
  }

  return {
    async getWeather() {
      const point = await locate();
      if (point === null) return { status: 'needs_city' };

      const key = locationKey(point);
      let weather: Weather;
      try {
        weather = await client.fetchCurrent(point);
      } catch {
        // Offline or the source failed: either way the saved result is the fallback.
        return savedWeather(key);
      }
      await store.saveCached(key, { weather, fetchedAt: now().toISOString() });
      return { status: 'ok', weather, source: 'live', ageMinutes: 0 };
    },

    async searchCities(query) {
      const text = query.trim();
      if (text.length < MIN_SEARCH_LENGTH) return { status: 'ok', cities: [] };
      try {
        return { status: 'ok', cities: await client.searchCities(text) };
      } catch {
        return { status: 'failed' };
      }
    },

    getCity: () => store.loadCity(),
    chooseCity: (city) => store.saveCity(city),
    async selectDeviceLocation() {
      permissionRefused = false;
      await store.saveCity(null);
    },
  };
}
