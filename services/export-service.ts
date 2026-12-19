import type { Item, Outfit, Rating } from '@/domain/closet-types';
import { toLocalDateString } from '@/domain/dates';
import {
  buildExportData,
  EXPORT_JSON_NAME,
  photoSources,
  planPhotoFiles,
} from '@/domain/export-format';

import { createZipWriter } from './zip-writer';

/** Everything an export reads. Satisfied by the repositories. */
export interface ExportSource {
  items: { list(): Promise<Item[]> };
  outfits: { list(): Promise<Outfit[]> };
  ratings: { list(): Promise<Rating[]> };
  settings: { getAll(): Promise<Record<string, string>> };
}

/** A zip being written to a temporary file. */
export interface ArchiveFile {
  write(chunk: Uint8Array): Promise<void>;
  /** Finishes the file and returns where it is. */
  close(): Promise<string>;
  /** Throws the unfinished file away. */
  discard(): Promise<void>;
}

/** The device capabilities an export needs. Implemented with Expo modules in the app. */
export interface ArchivePlatform {
  /** Rejects when the file is missing or cannot be read. */
  readFile(path: string): Promise<Uint8Array>;
  createArchive(name: string): Promise<ArchiveFile>;
  /** Opens the platform share sheet for the file. */
  share(uri: string): Promise<'shared' | 'unavailable'>;
}

export type ExportResult =
  | {
      status: 'shared';
      /** Photos and thumbnails in the archive. */
      photoCount: number;
      /** Photos that could not be read and are therefore not in the archive. */
      missingPhotos: number;
    }
  | { status: 'unavailable' }
  | { status: 'failed' };

export interface ExportService {
  /** Builds the archive and opens the share sheet. Never throws: a failure is a result. */
  exportAll(): Promise<ExportResult>;
}

export interface ExportServiceDeps {
  source: ExportSource;
  platform: ArchivePlatform;
  userId: string;
  /** Injected so tests control the date. */
  now: () => Date;
  /** Called with the time the export started, once the share sheet has been opened. */
  onExported: (startedAt: Date) => Promise<void>;
}

/**
 * Exports all items, outfits, ratings and settings as one zip: `data.json` plus a `photos/` folder.
 * The AI key is never read here: it lives only in secure storage, and settings that look like
 * secrets are dropped from the JSON as well.
 */
export function createExportService(deps: ExportServiceDeps): ExportService {
  const { source, platform } = deps;

  return {
    async exportAll() {
      // The start time stamps the export, so anything changed while it runs counts as newer.
      const startedAt = deps.now();
      let archive: ArchiveFile | null = null;
      try {
        const [items, outfits, ratings, settings] = await Promise.all([
          source.items.list(),
          source.outfits.list(),
          source.ratings.list(),
          source.settings.getAll(),
        ]);

        archive = await platform.createArchive(
          `wardrobe-export-${toLocalDateString(startedAt)}.zip`,
        );
        const zip = createZipWriter(archive);

        // Photos go in first, one at a time, so the JSON can list exactly the ones that made it.
        const plan = planPhotoFiles(photoSources(items));
        const included = new Map<string, string>();
        let missingPhotos = 0;
        for (const [sourcePath, archivePath] of plan) {
          let bytes: Uint8Array;
          try {
            bytes = await platform.readFile(sourcePath);
          } catch {
            missingPhotos += 1;
            continue;
          }
          await zip.addStored(archivePath, bytes);
          included.set(sourcePath, archivePath);
        }

        const data = buildExportData(
          {
            userId: deps.userId,
            exportedAt: startedAt.toISOString(),
            items,
            outfits,
            ratings,
            settings,
          },
          included,
        );
        await zip.addText(EXPORT_JSON_NAME, JSON.stringify(data, null, 2));
        await zip.finish();
        const uri = await archive.close();
        archive = null;

        if ((await platform.share(uri)) === 'unavailable') return { status: 'unavailable' };
        await deps.onExported(startedAt);
        return { status: 'shared', photoCount: included.size, missingPhotos };
      } catch {
        await archive?.discard().catch(() => undefined);
        return { status: 'failed' };
      }
    },
  };
}
