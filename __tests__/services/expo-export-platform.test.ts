import * as Sharing from 'expo-sharing';

import { createExpoArchivePlatform } from '@/services/expo-export-platform';

// The native modules are replaced by fakes: no files and no share sheet.
const mockState = {
  existing: new Set<string>(),
  created: [] as { uri: string; handle: { writeBytes: jest.Mock; close: jest.Mock } }[],
  deleted: [] as string[],
};
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    handle = { writeBytes: jest.fn(async () => undefined), close: jest.fn() };
    constructor(...parts: unknown[]) {
      this.uri = parts.map((part) => (typeof part === 'string' ? part : 'cache')).join('/');
    }
    get exists() {
      return mockState.existing.has(this.uri);
    }
    create() {
      mockState.existing.add(this.uri);
      mockState.created.push(this);
    }
    open() {
      return this.handle;
    }
    delete() {
      mockState.existing.delete(this.uri);
      mockState.deleted.push(this.uri);
    }
    async bytes() {
      return new Uint8Array([1, 2, 3]);
    }
  }
  return { File, Paths: { cache: 'cache' } };
});
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(), shareAsync: jest.fn() }));

const sharing = jest.mocked(Sharing);

beforeEach(() => {
  mockState.existing.clear();
  mockState.created.length = 0;
  mockState.deleted.length = 0;
  jest.clearAllMocks();
});

describe('expo archive platform', () => {
  it('reads a stored file as bytes', async () => {
    expect([...(await createExpoArchivePlatform().readFile('file:///photos/a.jpg'))]).toEqual([
      1, 2, 3,
    ]);
  });

  it('writes the archive into the cache folder, a piece at a time, and returns where it is', async () => {
    const archive = await createExpoArchivePlatform().createArchive('wardrobe-export.zip');
    await archive.write(new Uint8Array([9, 8]));
    await archive.write(new Uint8Array([7]));
    const uri = await archive.close();

    expect(uri).toBe('cache/wardrobe-export.zip');
    const { handle } = mockState.created[0];
    expect(handle.writeBytes.mock.calls.map(([chunk]) => [...chunk])).toEqual([[9, 8], [7]]);
    expect(handle.close).toHaveBeenCalledTimes(1);
    expect(mockState.deleted).toEqual([]);
  });

  it('replaces an export of the same name that is already there', async () => {
    mockState.existing.add('cache/wardrobe-export.zip');
    await createExpoArchivePlatform().createArchive('wardrobe-export.zip');
    expect(mockState.deleted).toEqual(['cache/wardrobe-export.zip']);
  });

  it('discarding closes and removes the unfinished file, once', async () => {
    const archive = await createExpoArchivePlatform().createArchive('wardrobe-export.zip');
    await archive.discard();
    await archive.discard();

    expect(mockState.created[0].handle.close).toHaveBeenCalledTimes(1);
    expect(mockState.deleted).toEqual(['cache/wardrobe-export.zip']);
  });

  it('opens the share sheet for a zip file', async () => {
    sharing.isAvailableAsync.mockResolvedValue(true);

    expect(await createExpoArchivePlatform().share('cache/a.zip')).toBe('shared');
    expect(sharing.shareAsync).toHaveBeenCalledWith('cache/a.zip', {
      mimeType: 'application/zip',
      UTI: 'public.zip-archive',
      dialogTitle: 'Export your wardrobe',
    });
  });

  it('says so when the device cannot share', async () => {
    sharing.isAvailableAsync.mockResolvedValue(false);

    expect(await createExpoArchivePlatform().share('cache/a.zip')).toBe('unavailable');
    expect(sharing.shareAsync).not.toHaveBeenCalled();
  });
});
