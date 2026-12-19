import { createStore, type StoreApi } from 'zustand/vanilla';

import { dismissReminder, loadReminderState } from '@/data/export-state';
import type { SettingsRepository } from '@/data/settings-repository';
import { describeReminder, shouldShowReminder } from '@/domain/export-reminder';
import type { ExportResult, ExportService } from '@/services/export-service';

export interface ExportDeps {
  service: Pick<ExportService, 'exportAll'>;
  settings: Pick<SettingsRepository, 'get' | 'set'>;
  /** How many items are in the closet now. */
  getItemCount: () => number;
  now: () => Date;
}

export interface ExportState {
  /** The reminder banner text, or null when no reminder is due. */
  reminder: string | null;
  status: 'idle' | 'exporting';
  /** What happened the last time the user exported, in words for the screen. */
  message: string | null;
  /** Works out whether the reminder is due. Call when a screen that shows it opens. */
  refresh(): Promise<void>;
  /** Builds the archive and opens the share sheet. */
  exportNow(): Promise<void>;
  /** Hides the reminder for 7 days. */
  dismiss(): Promise<void>;
}

export const EXPORT_UNAVAILABLE_MESSAGE =
  'This device cannot share files, so nothing was exported.';
export const EXPORT_FAILED_MESSAGE = 'The export failed, so nothing was shared. Please try again.';

export function describeExportResult(result: ExportResult): string {
  switch (result.status) {
    case 'shared': {
      const photos = `${result.photoCount} ${result.photoCount === 1 ? 'photo' : 'photos'}`;
      const missing =
        result.missingPhotos > 0
          ? ` ${result.missingPhotos} ${result.missingPhotos === 1 ? 'photo was' : 'photos were'} missing and left out.`
          : '';
      return `Export ready with ${photos}.${missing}`;
    }
    case 'unavailable':
      return EXPORT_UNAVAILABLE_MESSAGE;
    case 'failed':
      return EXPORT_FAILED_MESSAGE;
  }
}

export function createExportStore(deps: ExportDeps): StoreApi<ExportState> {
  return createStore<ExportState>((set, get) => {
    const refresh = async () => {
      try {
        const state = await loadReminderState(deps.settings, deps.getItemCount());
        const now = deps.now();
        set({ reminder: shouldShowReminder(state, now) ? describeReminder(state, now) : null });
      } catch {
        // The reminder is a convenience: if it cannot be worked out, show none.
        set({ reminder: null });
      }
    };

    return {
      reminder: null,
      status: 'idle',
      message: null,

      refresh,

      async exportNow() {
        if (get().status === 'exporting') return;
        set({ status: 'exporting', message: null });
        const result = await deps.service.exportAll();
        set({ status: 'idle', message: describeExportResult(result) });
        await refresh();
      },

      async dismiss() {
        set({ reminder: null });
        await dismissReminder(deps.settings, deps.now());
      },
    };
  });
}
