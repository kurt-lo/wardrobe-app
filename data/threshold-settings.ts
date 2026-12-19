import {
  DEFAULT_THRESHOLDS,
  validateThresholds,
  type ThresholdValidation,
} from '@/domain/threshold-settings';
import type { WeatherThresholds } from '@/domain/weather-rules';

import type { SettingsRepository } from './settings-repository';

export const COLD_THRESHOLD_KEY = 'cold_threshold_c';
export const HOT_THRESHOLD_KEY = 'hot_threshold_c';

type SettingsStore = Pick<SettingsRepository, 'get' | 'set' | 'delete'>;

/** The saved thresholds in °C, or the defaults for anything missing or no longer valid. */
export async function loadThresholds(settings: SettingsStore): Promise<WeatherThresholds> {
  const [cold, hot] = await Promise.all([
    settings.get(COLD_THRESHOLD_KEY),
    settings.get(HOT_THRESHOLD_KEY),
  ]);
  const result = validateThresholds(
    cold === null ? DEFAULT_THRESHOLDS.coldMaxC : Number(cold),
    hot === null ? DEFAULT_THRESHOLDS.hotMinC : Number(hot),
  );
  return result.valid ? result.thresholds : DEFAULT_THRESHOLDS;
}

/**
 * Saves both thresholds, in °C, only if the cold one is lower than the hot one. A rejected change
 * writes nothing, so the previous values stay.
 */
export async function saveThresholds(
  settings: SettingsStore,
  coldMaxC: number,
  hotMinC: number,
): Promise<ThresholdValidation> {
  const result = validateThresholds(coldMaxC, hotMinC);
  if (result.valid) {
    await settings.set(COLD_THRESHOLD_KEY, String(coldMaxC));
    await settings.set(HOT_THRESHOLD_KEY, String(hotMinC));
  }
  return result;
}

/** Removes the saved values, so the defaults apply again. */
export async function resetThresholds(settings: SettingsStore): Promise<WeatherThresholds> {
  await settings.delete(COLD_THRESHOLD_KEY);
  await settings.delete(HOT_THRESHOLD_KEY);
  return DEFAULT_THRESHOLDS;
}
