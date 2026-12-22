import { parseAppearanceMode, type AppearanceMode } from '@/domain/appearance';

import type { SettingsRepository } from './settings-repository';

export const APPEARANCE_MODE_KEY = 'appearance_mode';

/** The saved appearance, or the device's when nothing valid is saved. */
export async function loadAppearanceMode(
  settings: Pick<SettingsRepository, 'get'>,
): Promise<AppearanceMode> {
  return parseAppearanceMode(await settings.get(APPEARANCE_MODE_KEY));
}

export const saveAppearanceMode = (
  settings: Pick<SettingsRepository, 'set'>,
  mode: AppearanceMode,
): Promise<void> => settings.set(APPEARANCE_MODE_KEY, mode);
