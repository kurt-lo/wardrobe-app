import type { Item, Outfit, Rating } from './closet-types';
import { EXPORT_BOOKKEEPING_KEYS } from './export-reminder';

/** Bump when the shape of `ExportData` changes, so a later version can read older exports. */
export const EXPORT_FORMAT_VERSION = 1;
export const EXPORT_JSON_NAME = 'data.json';
export const EXPORT_PHOTO_FOLDER = 'photos';

/** A setting whose name suggests a secret is never exported, whatever is stored under it. */
const SECRET_SETTING = /key|secret|token|password/i;

/** The contents of `data.json`. The photo paths point inside the archive. */
export interface ExportData {
  formatVersion: number;
  exportedAt: string;
  userId: string;
  items: Item[];
  outfits: Outfit[];
  ratings: Rating[];
  settings: Record<string, string>;
}

export interface ExportInput {
  userId: string;
  exportedAt: string;
  items: readonly Item[];
  outfits: readonly Outfit[];
  ratings: readonly Rating[];
  settings: Readonly<Record<string, string>>;
}

/** Every distinct stored photo and thumbnail the items point at. */
export function photoSources(
  items: readonly Pick<Item, 'photoPath' | 'thumbnailPath'>[],
): string[] {
  const sources = new Set<string>();
  for (const item of items) {
    if (item.photoPath !== null) sources.add(item.photoPath);
    if (item.thumbnailPath !== null) sources.add(item.thumbnailPath);
  }
  return [...sources];
}

function safeFileName(source: string): string {
  const last = source.split(/[\\/]/).pop() ?? '';
  const cleaned = last.replace(/[^A-Za-z0-9._-]/g, '_').replace(/\.{2,}/g, '.');
  return cleaned === '' || cleaned === '.' ? 'photo.jpg' : cleaned;
}

/** Names each source file inside the archive: a safe file name under `photos/`, unique per file. */
export function planPhotoFiles(sources: readonly string[]): Map<string, string> {
  const plan = new Map<string, string>();
  const taken = new Set<string>();
  for (const source of sources) {
    const name = safeFileName(source);
    const dot = name.lastIndexOf('.');
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const extension = dot > 0 ? name.slice(dot) : '';
    let candidate = name;
    for (let copy = 2; taken.has(candidate); copy += 1) candidate = `${stem}-${copy}${extension}`;
    taken.add(candidate);
    plan.set(source, `${EXPORT_PHOTO_FOLDER}/${candidate}`);
  }
  return plan;
}

/**
 * Builds the JSON for an export. `photoFiles` maps a stored photo to its path in the archive, and
 * only for photos that really are in it: any other photo path becomes null. Settings that look like
 * secrets and the export bookkeeping are left out.
 */
export function buildExportData(
  input: ExportInput,
  photoFiles: ReadonlyMap<string, string>,
): ExportData {
  const inArchive = (path: string | null) =>
    path === null ? null : (photoFiles.get(path) ?? null);
  const settings = Object.fromEntries(
    Object.entries(input.settings).filter(
      ([key]) => !SECRET_SETTING.test(key) && !EXPORT_BOOKKEEPING_KEYS.includes(key),
    ),
  );
  return {
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: input.exportedAt,
    userId: input.userId,
    items: input.items.map((item) => ({
      ...item,
      photoPath: inArchive(item.photoPath),
      thumbnailPath: inArchive(item.thumbnailPath),
    })),
    outfits: [...input.outfits],
    ratings: [...input.ratings],
    settings,
  };
}
