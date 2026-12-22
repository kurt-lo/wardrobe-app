import { Appearance } from 'react-native';

import type { AppearanceMode } from '@/domain/appearance';

/**
 * Overrides the device's light or dark setting for this app, or follows it again for `system`.
 * `useColorScheme` reports the result, so every themed component and native control updates.
 */
export function applyNativeAppearance(mode: AppearanceMode): void {
  Appearance.setColorScheme(mode === 'system' ? 'auto' : mode);
}
