import { DEFAULT_DAILY_CAP, validateDailyCap, type CapValidation } from '@/domain/ai-usage';

import type { SettingsRepository } from './settings-repository';

export const DAILY_CAP_KEY = 'ai_daily_cap';
export const PHOTO_NOTICE_KEY = 'ai_photo_notice_accepted';

type SettingsStore = Pick<SettingsRepository, 'get' | 'set'>;

/** The saved daily cap, or the default when none is saved or the saved value is damaged. */
export async function loadDailyCap(settings: SettingsStore): Promise<number> {
  const text = await settings.get(DAILY_CAP_KEY);
  if (text === null) return DEFAULT_DAILY_CAP;
  const result = validateDailyCap(text);
  return result.valid ? result.cap : DEFAULT_DAILY_CAP;
}

/** Saves the cap only if it is valid; a rejected value writes nothing. */
export async function saveDailyCap(
  settings: SettingsStore,
  input: number | string,
): Promise<CapValidation> {
  const result = validateDailyCap(input);
  if (result.valid) await settings.set(DAILY_CAP_KEY, String(result.cap));
  return result;
}

/** Whether the user already confirmed the "photo goes to a third party" notice. */
export async function hasAcceptedPhotoNotice(settings: SettingsStore): Promise<boolean> {
  return (await settings.get(PHOTO_NOTICE_KEY)) === 'true';
}

export async function acceptPhotoNotice(settings: SettingsStore): Promise<void> {
  await settings.set(PHOTO_NOTICE_KEY, 'true');
}
