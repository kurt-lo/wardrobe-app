import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, useColorScheme } from 'react-native';

import { minTouchTarget, paletteFor, type Palette } from '@/domain/theme';

/** Gaps and padding used on every screen, so margins line up. */
export const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

/** Corner radii: photos, inputs, cards, and fully rounded buttons and chips. */
export const RADIUS = { sm: 12, md: 16, lg: 24, pill: 999 } as const;

/** The colors for the system's light or dark appearance. Follows it live. */
export function useTheme(): Palette {
  return paletteFor(useColorScheme());
}

/** The smallest touch target on this platform: 44 pt on iOS, 48 dp on Android. */
export function useMinTarget(): number {
  return minTouchTarget(Platform.OS);
}

/** Follows a system accessibility setting. False until it is read, and when it cannot be. */
function useAccessibilitySetting(
  read: () => Promise<boolean>,
  event: 'reduceMotionChanged' | 'reduceTransparencyChanged',
): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let active = true;
    read().then(
      (value) => active && setEnabled(value),
      () => undefined,
    );
    const subscription = AccessibilityInfo.addEventListener(event, setEnabled);
    return () => {
      active = false;
      subscription.remove();
    };
  }, [read, event]);
  return enabled;
}

const readReducedMotion = () => AccessibilityInfo.isReduceMotionEnabled();
const readReducedTransparency = () => AccessibilityInfo.isReduceTransparencyEnabled();

/** True when the system's reduced-motion setting is on. Follows it live. */
export const useReducedMotion = (): boolean =>
  useAccessibilitySetting(readReducedMotion, 'reduceMotionChanged');

/** True when the system's reduce-transparency setting is on (iOS). Follows it live. */
export const useReducedTransparency = (): boolean =>
  useAccessibilitySetting(readReducedTransparency, 'reduceTransparencyChanged');

/** From this text size, half a screen is too narrow for item names. */
export const ONE_COLUMN_FONT_SCALE = 1.5;
