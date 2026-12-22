/** How the user wants the app to look: like the device, or always light or dark. */
export const APPEARANCE_MODES = ['system', 'light', 'dark'] as const;
export type AppearanceMode = (typeof APPEARANCE_MODES)[number];

export const DEFAULT_APPEARANCE_MODE: AppearanceMode = 'system';

/** Reads a stored value. Anything that is not a known mode follows the device. */
export function parseAppearanceMode(stored: string | null): AppearanceMode {
  return APPEARANCE_MODES.find((mode) => mode === stored) ?? DEFAULT_APPEARANCE_MODE;
}
