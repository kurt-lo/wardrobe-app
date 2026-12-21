import { makeExpoThumbnails } from '@/services/expo-perf-platform';

const mockState = {
  written: [] as Uint8Array[],
  copied: [] as string[],
  deleted: [] as string[],
  renderFailures: 0,
  renders: 0,
};
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    exists = false;
    constructor(...parts: unknown[]) {
      this.uri = parts.map((part) => (typeof part === 'string' ? part : 'dir')).join('/');
    }
    create() {}
    write(bytes: Uint8Array) {
      mockState.written.push(bytes);
    }
    copy(destination: { uri: string }) {
      mockState.copied.push(destination.uri);
    }
    delete() {
      mockState.deleted.push(this.uri);
    }
  }
  class Directory {
    create() {}
  }
  return { File, Directory, Paths: { document: 'doc', cache: 'cache' } };
});
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: () => ({
      renderAsync: async () => {
        mockState.renders += 1;
        if (mockState.renderFailures > 0) {
          mockState.renderFailures -= 1;
          throw new Error('Loading bitmap failed');
        }
        return { saveAsync: async () => ({ uri: 'cache/rendered.jpg' }) };
      },
    }),
  },
}));

describe('expo performance thumbnails', () => {
  beforeEach(() => {
    mockState.written.length = 0;
    mockState.copied.length = 0;
    mockState.deleted.length = 0;
    mockState.renderFailures = 0;
    mockState.renders = 0;
  });

  it('makes one JPEG file per variant in the app folder and cleans up its temporary files', async () => {
    const paths = await makeExpoThumbnails(3);

    expect(paths).toEqual(['dir/thumb-0.jpg', 'dir/thumb-1.jpg', 'dir/thumb-2.jpg']);
    expect(mockState.written).toHaveLength(3);
    expect([...mockState.written[0].slice(1, 4)]).toEqual([0x50, 0x4e, 0x47]); // a PNG
    expect(mockState.copied).toEqual(paths);
    expect(mockState.deleted.filter((uri) => uri.includes('perf-source'))).toHaveLength(3);
  });

  it('tries again when the device cannot read a file yet', async () => {
    mockState.renderFailures = 2;
    await expect(makeExpoThumbnails(1)).resolves.toEqual(['dir/thumb-0.jpg']);
    expect(mockState.renders).toBe(3);
  });

  it('gives up after three attempts and still removes its temporary file', async () => {
    mockState.renderFailures = 10;
    await expect(makeExpoThumbnails(1)).rejects.toThrow('Loading bitmap failed');
    expect(mockState.renders).toBe(3);
    expect(mockState.deleted.some((uri) => uri.includes('perf-source'))).toBe(true);
  });
});
