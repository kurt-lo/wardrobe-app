import {
  DEFAULT_RECENT_WEAR_DAYS,
  validateRecentWearDays,
  type RecentWearValidation,
} from '@/domain/recent-wear';

import type { SettingsRepository } from './settings-repository';

export const RECENT_WEAR_DAYS_KEY = 'recent_wear_days';

type SettingsStore = Pick<SettingsRepository, 'get' | 'set'>;

/** The recent-wear window in days: the saved value, or 3 when nothing valid is saved. */
export async function loadRecentWearDays(settings: SettingsStore): Promise<number> {
  const saved = await settings.get(RECENT_WEAR_DAYS_KEY);
  if (saved === null) return DEFAULT_RECENT_WEAR_DAYS;
  const result = validateRecentWearDays(Number(saved));
  return result.valid ? result.windowDays : DEFAULT_RECENT_WEAR_DAYS;
}

/** Saves the window only if it is valid; a rejected value changes nothing. */
export async function saveRecentWearDays(
  settings: SettingsStore,
  days: number,
): Promise<RecentWearValidation> {
  const result = validateRecentWearDays(days);
  if (result.valid) await settings.set(RECENT_WEAR_DAYS_KEY, String(days));
  return result;
}
