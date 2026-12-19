import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, useColorScheme } from 'react-native';

import { minTouchTarget, paletteFor, type Palette } from '@/domain/theme';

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
