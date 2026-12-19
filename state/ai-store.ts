import { createStore, type StoreApi } from 'zustand/vanilla';

import {
  acceptPhotoNotice,
  hasAcceptedPhotoNotice,
  loadDailyCap,
  saveDailyCap,
} from '@/data/ai-settings';
import type { SettingsRepository } from '@/data/settings-repository';
import { DEFAULT_DAILY_CAP, type CapValidation } from '@/domain/ai-usage';
import type { AiKeyStore } from '@/services/ai-service';

export interface AiSettingsDeps {
  /** The only place the key is kept: the platform's secure storage. */
  keys: AiKeyStore;
  settings: Pick<SettingsRepository, 'get' | 'set'>;
}

export interface AiState {
  /** True when a key is stored. The key itself is never held here. */
  enabled: boolean;
  dailyCap: number;

  load(): Promise<void>;
  saveKey(key: string): Promise<{ ok: true } | { ok: false; message: string }>;
  removeKey(): Promise<void>;
  saveDailyCap(input: string): Promise<CapValidation>;
  hasAcceptedPhotoNotice(): Promise<boolean>;
  acceptPhotoNotice(): Promise<void>;
}

export function createAiStore(deps: AiSettingsDeps): StoreApi<AiState> {
  return createStore<AiState>((set) => ({
    enabled: false,
    dailyCap: DEFAULT_DAILY_CAP,

    async load() {
      const [key, dailyCap] = await Promise.all([deps.keys.get(), loadDailyCap(deps.settings)]);
      set({ enabled: key !== null, dailyCap });
    },

    async saveKey(key) {
      const trimmed = key.trim();
      if (trimmed === '') return { ok: false, message: 'Enter your AI key first.' };
      await deps.keys.set(trimmed);
      set({ enabled: true });
      return { ok: true };
    },

    async removeKey() {
      await deps.keys.remove();
      set({ enabled: false });
    },

    async saveDailyCap(input) {
      const result = await saveDailyCap(deps.settings, input);
      if (result.valid) set({ dailyCap: result.cap });
      return result;
    },

    hasAcceptedPhotoNotice: () => hasAcceptedPhotoNotice(deps.settings),
    acceptPhotoNotice: () => acceptPhotoNotice(deps.settings),
  }));
}
