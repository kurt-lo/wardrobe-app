import { isCity, type City } from '@/domain/city';
import type { CachedWeather } from '@/domain/weather-status';

import type { SettingsRepository } from './settings-repository';
import type { WeatherCacheRepository } from './weather-cache-repository';

export const WEATHER_CITY_KEY = 'weather_city';

/**
 * What the weather service remembers between runs: the last result per location and the chosen
 * city. The service declares the same shape as its own interface, so `data/` stays free of `services/`.
 */
export function createWeatherStorage(
  cache: Pick<WeatherCacheRepository, 'get' | 'save'>,
  settings: Pick<SettingsRepository, 'get' | 'set' | 'delete'>,
) {
  return {
    loadCached: (locationKey: string): Promise<CachedWeather | null> => cache.get(locationKey),
    saveCached: (locationKey: string, cached: CachedWeather): Promise<void> =>
      cache.save(locationKey, cached),

    /** The saved city, or null when none is saved or the saved value is damaged. */
    async loadCity(): Promise<City | null> {
      const text = await settings.get(WEATHER_CITY_KEY);
      if (text === null) return null;
      try {
        const value: unknown = JSON.parse(text);
        return isCity(value) ? value : null;
      } catch {
        return null;
      }
    },
    /** Saves the city, or forgets it when given null (so the device location is used again). */
    async saveCity(city: City | null): Promise<void> {
      if (city === null) await settings.delete(WEATHER_CITY_KEY);
      else await settings.set(WEATHER_CITY_KEY, JSON.stringify(city));
    },
  };
}
