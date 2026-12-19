import {
  DATA_CHANGED_KEY,
  LAST_EXPORT_KEY,
  REMINDER_DISMISSED_KEY,
  type ReminderState,
} from '@/domain/export-reminder';

import type { SettingsRepository } from './settings-repository';

type SettingsStore = Pick<SettingsRepository, 'get' | 'set'>;

/** What the reminder needs to decide, read from settings. `itemCount` comes from the closet. */
export async function loadReminderState(
  settings: SettingsStore,
  itemCount: number,
): Promise<ReminderState> {
  const [lastExportAt, dataChangedAt, dismissedAt] = await Promise.all([
    settings.get(LAST_EXPORT_KEY),
    settings.get(DATA_CHANGED_KEY),
    settings.get(REMINDER_DISMISSED_KEY),
  ]);
  return { lastExportAt, dataChangedAt, dismissedAt, itemCount };
}

/** Items, outfits or ratings changed at `at`. */
export const markChanged = (settings: SettingsStore, at: Date) =>
  settings.set(DATA_CHANGED_KEY, at.toISOString());

/** An export was made from the data as it was at `at`. */
export const markExported = (settings: SettingsStore, at: Date) =>
  settings.set(LAST_EXPORT_KEY, at.toISOString());

/** The user dismissed the reminder at `at`. */
export const dismissReminder = (settings: SettingsStore, at: Date) =>
  settings.set(REMINDER_DISMISSED_KEY, at.toISOString());
