export const MAX_PHOTO_SIDE_PX = 1600;
export const THUMBNAIL_SIDE_PX = 300;

export interface Dimensions {
  width?: number;
  height?: number;
}

/**
 * Scales to fit `maxSide` on the longest side, keeping the aspect ratio and never enlarging.
 * If the source size is unknown (0), only the width is capped and the platform keeps the ratio.
 */
export function fitLongestSide(width: number, height: number, maxSide: number): Dimensions {
  if (width <= 0 || height <= 0) return { width: maxSide };
  const longest = Math.max(width, height);
  if (longest <= maxSide) return { width, height };
  const scale = maxSide / longest;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
