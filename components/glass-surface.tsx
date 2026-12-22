import { BlurView } from 'expo-blur';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { layerColor } from '@/domain/theme';

import { useReducedTransparency, useTheme } from './theme';

/** Android blurs efficiently from version 12, which is API level 31. */
const MIN_ANDROID_BLUR_API = 31;
const BLUR_INTENSITY = 60;

export type BlurTarget = RefObject<ComponentRef<typeof View> | null>;

const canBlur = (): boolean =>
  Platform.OS === 'ios' ||
  (Platform.OS === 'android' && Number(Platform.Version) >= MIN_ANDROID_BLUR_API);

interface GlassSurfaceProps {
  /** The view whose content shows through, which Android needs to know. */
  blurTarget: BlurTarget;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * Frosted glass over moving content. It is a solid color instead where blur is slow or missing, and
 * when the user asks the system for less transparency. Use it sparingly: each one blurs live.
 */
export function GlassSurface({ blurTarget, style, children }: GlassSurfaceProps) {
  const theme = useTheme();
  const reducedTransparency = useReducedTransparency();
  if (reducedTransparency || !canBlur()) {
    return (
      <View testID="glass-solid" style={[style, { backgroundColor: theme.barSolid }]}>
        {children}
      </View>
    );
  }
  return (
    <BlurView
      testID="glass-blur"
      blurTarget={blurTarget}
      blurMethod="dimezisBlurViewSdk31Plus"
      intensity={BLUR_INTENSITY}
      style={[style, styles.clip]}
    >
      <View style={[StyleSheet.absoluteFill, { backgroundColor: layerColor(theme.barTint) }]} />
      {children}
    </BlurView>
  );
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' } });
