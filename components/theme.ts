import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, useColorScheme } from 'react-native';

import { minTouchTarget, paletteFor, type Palette } from '@/domain/theme';

/** Gaps and padding used on every screen, so margins line up. */
export const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

/** Corner radii: small for buttons and photos, medium for banners and cards. */
export const RADIUS = { sm: 8, md: 12 } as const;

/** The colors for the system's light or dark appearance. Follows it live. */
export function useTheme(): Palette {
  return paletteFor(useColorScheme());
}

/** The smallest touch target on this platform: 44 pt on iOS, 48 dp on Android. */
export function useMinTarget(): number {
  return minTouchTarget(Platform.OS);
}

/** True when the system's reduced-motion setting is on. Follows it live. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => active && setReduced(enabled),
      () => undefined,
    );
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}
