import { createStore, type StoreApi } from 'zustand/vanilla';

import type { ItemRepository } from '@/data/item-repository';
import type { Item } from '@/domain/closet-types';
import { DEFAULT_FILTERS, type ClosetFilters } from '@/domain/closet-filter';
import { validateItemForm, type ItemFormValues, type RequiredField } from '@/domain/item-form';
import type { PhotoService } from '@/services/photo-service';

export interface ClosetDeps {
  items: Pick<ItemRepository, 'list' | 'create' | 'update' | 'delete'>;
  photos: Pick<PhotoService, 'deletePhotos'>;
}

export type SaveResult = { ok: true; item: Item } | { ok: false; missing: RequiredField[] };

export interface ClosetState {
  items: Item[];
  filters: ClosetFilters;
  loaded: boolean;
  load(): Promise<void>;
  setFilters(patch: Partial<ClosetFilters>): void;
  resetFilters(): void;
  /** Creates the item, or updates it when `id` is given. Nothing is saved if a required field is missing. */
  saveItem(values: ItemFormValues, id?: string): Promise<SaveResult>;
  /** Removes the item and its photo files. */
  deleteItem(id: string): Promise<boolean>;
}

export function createClosetStore(deps: ClosetDeps): StoreApi<ClosetState> {
  return createStore<ClosetState>((set, get) => {
    const reload = async () => set({ items: await deps.items.list(), loaded: true });

    return {
      items: [],
      filters: DEFAULT_FILTERS,
      loaded: false,

      load: reload,

      setFilters: (patch) => set((state) => ({ filters: { ...state.filters, ...patch } })),
      resetFilters: () => set({ filters: DEFAULT_FILTERS }),

      async saveItem(values, id) {
        const result = validateItemForm(values);
        if (!result.valid) return { ok: false, missing: result.missing };

        let saved: Item | null;
        if (id === undefined) {
          saved = await deps.items.create(result.input);
        } else {
          const previous = get().items.find((item) => item.id === id);
          saved = await deps.items.update(id, result.input);
          if (saved && previous && previous.photoPath !== saved.photoPath) {
            await deps.photos.deletePhotos([previous.photoPath, previous.thumbnailPath]);
          }
        }
        if (saved === null) throw new Error(`Item ${id} no longer exists`);
        await reload();
        return { ok: true, item: saved };
      },

      async deleteItem(id) {
        const item = get().items.find((entry) => entry.id === id);
        const deleted = await deps.items.delete(id);
        if (deleted && item) await deps.photos.deletePhotos([item.photoPath, item.thumbnailPath]);
        await reload();
        return deleted;
      },
    };
  });
}
