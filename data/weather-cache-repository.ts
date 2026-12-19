import type { CachedWeather } from '@/domain/weather-status';
import type { Weather } from '@/domain/weather-rules';

import type { RepositoryContext } from './repository-context';

interface WeatherCacheRow {
  payload: string;
  fetched_at: string;
}

function parseWeather(payload: string): Weather | null {
  try {
    const value = JSON.parse(payload) as Partial<Weather> | null;
    if (
      typeof value?.temperatureC === 'number' &&
      Number.isFinite(value.temperatureC) &&
      typeof value.rainProbability === 'number' &&
      Number.isFinite(value.rainProbability)
    ) {
      return { temperatureC: value.temperatureC, rainProbability: value.rainProbability };
    }
  } catch {
    // A damaged row is treated as no cache, never as a failure.
  }
  return null;
}

/** The last successful weather result for each location, with the time it was fetched. */
export class WeatherCacheRepository {
  constructor(private readonly ctx: RepositoryContext) {}

  async get(locationKey: string): Promise<CachedWeather | null> {
    const row = await this.ctx.db.first<WeatherCacheRow>(
      'SELECT payload, fetched_at FROM weather_cache WHERE user_id = ? AND location_key = ?',
      [this.ctx.userId, locationKey],
    );
    if (!row) return null;
    const weather = parseWeather(row.payload);
    return weather === null ? null : { weather, fetchedAt: row.fetched_at };
  }

  async save(locationKey: string, cached: CachedWeather): Promise<void> {
    await this.ctx.db.run(
      `INSERT INTO weather_cache (id, user_id, location_key, payload, fetched_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (user_id, location_key)
       DO UPDATE SET payload = excluded.payload, fetched_at = excluded.fetched_at`,
      [
        this.ctx.newId(),
        this.ctx.userId,
        locationKey,
        JSON.stringify(cached.weather),
        cached.fetchedAt,
      ],
    );
  }
}
