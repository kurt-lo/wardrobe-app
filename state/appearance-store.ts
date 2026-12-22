import { createStore, type StoreApi } from 'zustand/vanilla';

import { loadAppearanceMode, saveAppearanceMode } from '@/data/appearance-settings';
import type { SettingsRepository } from '@/data/settings-repository';
import { DEFAULT_APPEARANCE_MODE, type AppearanceMode } from '@/domain/appearance';

export interface AppearanceDeps {
  settings: Pick<SettingsRepository, 'get' | 'set'>;
  /** Makes the whole app, native controls included, use this appearance. */
  apply: (mode: AppearanceMode) => void;
}

export interface AppearanceState {
  mode: AppearanceMode;
  /** Applies the saved choice. Call before the first screen is shown. */
  load(): Promise<void>;
  /** Applies a choice at once and remembers it. */
  setMode(mode: AppearanceMode): Promise<void>;
}

export function createAppearanceStore(deps: AppearanceDeps): StoreApi<AppearanceState> {
  return createStore<AppearanceState>((set) => ({
    mode: DEFAULT_APPEARANCE_MODE,

    async load() {
      const mode = await loadAppearanceMode(deps.settings);
      deps.apply(mode);
      set({ mode });
    },

    async setMode(mode) {
      deps.apply(mode);
      set({ mode });
      await saveAppearanceMode(deps.settings, mode);
    },
  }));
}
