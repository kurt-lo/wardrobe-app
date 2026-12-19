import { ImageManipulator } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { createExpoPhotoPlatform } from '@/services/expo-photo-platform';

// Everything native is replaced by fakes: no camera, no files and no network.
jest.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-1' }));
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: { manipulate: jest.fn() },
}));
jest.mock('expo-file-system', () => {
  const instances: { uri: string; copy: jest.Mock; delete: jest.Mock }[] = [];
  const missing = new Set<string>();
  class File {
    uri: string;
    get exists() {
      return !missing.has(this.uri);
    }
    copy = jest.fn(async () => undefined);
    delete = jest.fn();
    constructor(...parts: unknown[]) {
      this.uri = parts.map((part) => (typeof part === 'string' ? part : '')).join('/');
      instances.push(this);
    }
  }
  class Directory {
    create = jest.fn();
  }
  return {
    File,
    Directory,
    Paths: { document: 'doc' },
    __instances: instances,
    __missing: missing,
  };
});

const picker = jest.mocked(ImagePicker);
const asset = { uri: 'file:///cam.jpg', width: 4000, height: 3000 };

describe('expo photo platform', () => {
  it('reports whether camera access was granted', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false } as never);
    expect(await createExpoPhotoPlatform().requestCameraPermission()).toBe(false);
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true } as never);
    expect(await createExpoPhotoPlatform().requestCameraPermission()).toBe(true);
  });

  it('returns the picked camera and library images, or null when cancelled', async () => {
    const platform = createExpoPhotoPlatform();
    picker.launchCameraAsync.mockResolvedValue({ canceled: false, assets: [asset] } as never);
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset] } as never);
    expect(await platform.launchCamera()).toEqual(asset);
    expect(await platform.launchLibrary()).toEqual(asset);

    picker.launchCameraAsync.mockResolvedValue({ canceled: true, assets: null } as never);
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [] } as never);
    expect(await platform.launchCamera()).toBeNull();
    expect(await platform.launchLibrary()).toBeNull();
  });

  it('resizes, saves into the photos folder and removes the temporary file', async () => {
    const resize = jest.fn();
    const saveAsync = jest.fn(async () => ({ uri: 'file:///cache/out.jpg' }));
    jest.mocked(ImageManipulator.manipulate).mockReturnValue({
      resize,
      renderAsync: async () => ({ saveAsync }),
    } as never);

    const stored = await createExpoPhotoPlatform().resizeAndSave(
      'file:///cam.jpg',
      { width: 1600, height: 1200 },
      'a.jpg',
    );

    expect(resize).toHaveBeenCalledWith({ width: 1600, height: 1200 });
    expect(saveAsync).toHaveBeenCalledWith({ format: 'jpeg', compress: 0.8 });
    expect(stored).toContain('a.jpg');
    const { __instances } = jest.requireMock('expo-file-system') as {
      __instances: { uri: string; copy: jest.Mock; delete: jest.Mock }[];
    };
    const temporary = __instances.find((file) => file.uri === 'file:///cache/out.jpg');
    expect(temporary?.copy).toHaveBeenCalledTimes(1);
    expect(temporary?.delete).toHaveBeenCalledTimes(1);
  });

  it('deletes a stored file only when it exists', async () => {
    const { __instances, __missing } = jest.requireMock('expo-file-system') as {
      __instances: { uri: string; delete: jest.Mock }[];
      __missing: Set<string>;
    };
    __missing.add('file:///photos/gone.jpg');
    const platform = createExpoPhotoPlatform();

    await platform.deleteFile('file:///photos/there.jpg');
    await platform.deleteFile('file:///photos/gone.jpg');

    const there = __instances.find((file) => file.uri === 'file:///photos/there.jpg');
    const gone = __instances.find((file) => file.uri === 'file:///photos/gone.jpg');
    expect(there?.delete).toHaveBeenCalledTimes(1);
    expect(gone?.delete).not.toHaveBeenCalled();
  });

  it('creates ids with expo-crypto', () => {
    expect(createExpoPhotoPlatform().newId()).toBe('uuid-1');
  });
});
