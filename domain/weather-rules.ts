import type { Item } from './closet-types';

// All weather numbers live here so they can be tuned in one place.
/** At or below this temperature (°C) outerwear is required. */
export const COLD_MAX_C = 10;
/** At or above this temperature (°C) outerwear and warm items are excluded. */
export const HOT_MIN_C = 25;
/** At or above this rain probability (%) suede is excluded and waterproof is preferred. */
export const RAIN_MIN_PERCENT = 50;

/** The user-adjustable temperature thresholds, always in °C. The engine receives them as input. */
export interface WeatherThresholds {
  coldMaxC: number;
  hotMinC: number;
}

export const DEFAULT_THRESHOLDS: WeatherThresholds = { coldMaxC: COLD_MAX_C, hotMinC: HOT_MIN_C };

export interface Weather {
  temperatureC: number;
  /** Percent, 0 to 100. */
  rainProbability: number;
}

export type OuterwearRule = 'required' | 'forbidden' | 'optional';

/** Cold rule applies at the cold threshold and hot rule at the hot threshold. No weather: optional. */
export function outerwearRule(
  weather: Weather | null,
  thresholds: WeatherThresholds = DEFAULT_THRESHOLDS,
): OuterwearRule {
  if (weather === null) return 'optional';
  if (weather.temperatureC <= thresholds.coldMaxC) return 'required';
  if (weather.temperatureC >= thresholds.hotMinC) return 'forbidden';
  return 'optional';
}

export function isRainy(weather: Weather | null): boolean {
  return weather !== null && weather.rainProbability >= RAIN_MIN_PERCENT;
}

/**
 * True when a weather rule rules the item out. Reads only the fixed weather tags, never free text.
 * With no weather, nothing is blocked.
 */
export function isItemBlockedByWeather(
  item: Pick<Item, 'category' | 'weatherTags'>,
  weather: Weather | null,
  thresholds: WeatherThresholds = DEFAULT_THRESHOLDS,
): boolean {
  if (weather === null) return false;
  if (outerwearRule(weather, thresholds) === 'forbidden') {
    if (item.category === 'outerwear' || item.weatherTags.includes('warm')) return true;
  }
  return isRainy(weather) && item.weatherTags.includes('suede');
}

/** Items that earn the rain preference: waterproof ones, only when it is raining. */
export function rainFit(item: Pick<Item, 'weatherTags'>, weather: Weather | null): number {
  return isRainy(weather) && item.weatherTags.includes('waterproof') ? 1 : 0;
}
