import { unzipSync, strFromU8 } from 'fflate';

import type { ArchiveFile, ArchivePlatform } from '@/services/export-service';

export type FakeArchivePlatform = jest.Mocked<ArchivePlatform> & {
  /** Stored photo files by path. A missing path cannot be read. */
  files: Map<string, Uint8Array>;
  /** Bytes of the archive that was closed and shared. */
  archive: () => Uint8Array;
  archiveFile: { discard: jest.Mock; chunks: Uint8Array[] };
  failWrites: () => void;
};

/** An archive platform in memory: files in a map, the archive collected in pieces. No device needed. */
export function createFakeArchivePlatform(
  options: { files?: Record<string, number[]>; sharing?: 'shared' | 'unavailable' } = {},
): FakeArchivePlatform {
  const files = new Map(
    Object.entries(options.files ?? {}).map(([path, bytes]) => [path, new Uint8Array(bytes)]),
  );
  const archiveFile = { discard: jest.fn(async () => undefined), chunks: [] as Uint8Array[] };
  let writesFail = false;
  let closedUri: string | null = null;

  const file: ArchiveFile = {
    write: async (chunk) => {
      if (writesFail) throw new Error('disk full');
      archiveFile.chunks.push(chunk);
    },
    close: async () => {
      closedUri = 'file:///cache/wardrobe-export.zip';
      return closedUri;
    },
    discard: archiveFile.discard,
  };

  return {
    files,
    archiveFile,
    failWrites: () => {
      writesFail = true;
    },
    archive: () => {
      const size = archiveFile.chunks.reduce((total, chunk) => total + chunk.length, 0);
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of archiveFile.chunks) {
        bytes.set(chunk, offset);
        offset += chunk.length;
      }
      return bytes;
    },
    readFile: jest.fn(async (path: string) => {
      const bytes = files.get(path);
      if (!bytes) throw new Error(`No such file: ${path}`);
      return bytes;
    }),
    createArchive: jest.fn(async (_name: string) => file),
    share: jest.fn(async (_uri: string) => options.sharing ?? 'shared'),
  };
}

/** Opens the archive the fake platform collected: file names to bytes. */
export function readArchive(platform: FakeArchivePlatform): Record<string, Uint8Array> {
  return unzipSync(platform.archive());
}

export const archiveJson = (platform: FakeArchivePlatform) =>
  JSON.parse(strFromU8(readArchive(platform)['data.json'])) as Record<string, unknown> & {
    items: { id: string; name: string; photoPath: string | null; thumbnailPath: string | null }[];
    settings: Record<string, string>;
  };
