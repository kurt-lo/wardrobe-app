import type { Weather } from './weather-rules';

/** Offline, saved weather is used only while it is younger than this. */
export const CACHE_MAX_AGE_MINUTES = 6 * 60;

/** A weather result kept with the time it was fetched (ISO 8601). */
export interface CachedWeather {
  weather: Weather;
  fetchedAt: string;
}

/**
 * What the weather service found out. `needs_city` means there is no location to use (permission
 * denied or no position) so the user should pick a city. `unavailable` means weather rules are
 * skipped: weather could not be loaded, and saved weather is missing or too old.
 */
export type WeatherOutcome =
  | { status: 'ok'; weather: Weather; source: 'live' | 'cache'; ageMinutes: number }
  | { status: 'needs_city' }
  | { status: 'unavailable'; reason: 'no_connection' | 'stale_cache' };

/** Whole minutes since `fetchedAt`. Never negative; infinite when the time cannot be read. */
export function cacheAgeMinutes(fetchedAt: string, now: Date): number {
  const fetched = Date.parse(fetchedAt);
  if (Number.isNaN(fetched)) return Number.POSITIVE_INFINITY;
  return Math.max(0, Math.floor((now.getTime() - fetched) / 60_000));
}

export function isCacheUsable(ageMinutes: number): boolean {
  return ageMinutes < CACHE_MAX_AGE_MINUTES;
}

const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'} ago`;

export function formatAge(ageMinutes: number): string {
  if (ageMinutes < 1) return 'just now';
  if (ageMinutes < 60) return plural(ageMinutes, 'minute');
  return plural(Math.floor(ageMinutes / 60), 'hour');
}

/** The weather the rule engine should use, or null when its weather rules must be skipped. */
export function weatherForRules(outcome: WeatherOutcome): Weather | null {
  return outcome.status === 'ok' ? outcome.weather : null;
}

/** One line for the screen. */
export function describeWeather(outcome: WeatherOutcome): string {
  switch (outcome.status) {
    case 'ok': {
      const { temperatureC, rainProbability } = outcome.weather;
      const reading = `Weather: ${Math.round(temperatureC)} °C · ${rainProbability}% rain`;
      return outcome.source === 'live'
        ? reading
        : `${reading}. You are offline, so this is saved weather from ${formatAge(outcome.ageMinutes)}.`;
    }
    case 'needs_city':
      return 'Weather needs a location. Search for your city to use its weather.';
    case 'unavailable':
      return 'Weather is unavailable, so weather rules were skipped.';
  }
}
