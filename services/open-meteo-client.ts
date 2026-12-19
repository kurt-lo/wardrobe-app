import type { City, GeoPoint } from '@/domain/city';
import type { Weather } from '@/domain/weather-rules';

import type { WeatherClient } from './weather-service';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const MAX_CITY_RESULTS = 8;
const DEFAULT_TIMEOUT_MS = 5000;

export interface OpenMeteoOptions {
  /** Injected so tests never use the network. */
  fetch?: typeof fetch;
  /** How long to wait before giving up, so a hung connection never holds up a suggestion. */
  timeoutMs?: number;
}

/** Two decimals is about a kilometre: plenty for weather, and less than the device knows. */
const roundCoordinate = (value: number) => value.toFixed(2);

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

interface ForecastBody {
  current?: { temperature_2m?: unknown };
  hourly?: { precipitation_probability?: unknown };
}

interface GeocodingResult {
  name?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  admin1?: unknown;
  country?: unknown;
}

/**
 * Open-Meteo forecast and geocoding. No key is needed. Requests carry coordinates or the search
 * text, and never anything from the closet.
 */
export function createOpenMeteoClient(options: OpenMeteoOptions = {}): WeatherClient {
  const doFetch = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  async function getJson<T>(base: string, params: Record<string, string>): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await doFetch(`${base}?${new URLSearchParams(params).toString()}`, {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
      return (await response.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async fetchCurrent(point: GeoPoint): Promise<Weather> {
      const body = await getJson<ForecastBody>(FORECAST_URL, {
        latitude: roundCoordinate(point.latitude),
        longitude: roundCoordinate(point.longitude),
        current: 'temperature_2m',
        hourly: 'precipitation_probability',
        forecast_hours: '1',
        timezone: 'auto',
      });
      const temperatureC = body.current?.temperature_2m;
      const probabilities = body.hourly?.precipitation_probability;
      const rainProbability = Array.isArray(probabilities) ? probabilities[0] : undefined;
      // Without both numbers the weather rules would be guessing, so this counts as a failure and
      // the service falls back to saved weather.
      if (!isNumber(temperatureC) || !isNumber(rainProbability)) {
        throw new Error('Open-Meteo returned no usable weather');
      }
      return { temperatureC, rainProbability };
    },

    async searchCities(query: string): Promise<City[]> {
      const body = await getJson<{ results?: GeocodingResult[] }>(GEOCODING_URL, {
        name: query,
        count: String(MAX_CITY_RESULTS),
        language: 'en',
        format: 'json',
      });
      const cities: City[] = [];
      for (const result of body.results ?? []) {
        const { name, latitude, longitude, admin1, country } = result;
        if (typeof name !== 'string' || name === '') continue;
        if (!isNumber(latitude) || !isNumber(longitude)) continue;
        cities.push({
          name,
          region: typeof admin1 === 'string' ? admin1 : null,
          country: typeof country === 'string' ? country : null,
          latitude,
          longitude,
        });
      }
      return cities;
    },
  };
}
