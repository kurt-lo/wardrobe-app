import type { PhotoPlatform, PickedImage } from '@/services/photo-service';

interface FakeOptions {
  cameraGranted?: boolean;
  picked?: PickedImage | null;
}

/** A photo platform that records what it was asked to do. No camera, no files. */
export function createFakePhotoPlatform({ cameraGranted = true, picked }: FakeOptions = {}) {
  const image =
    picked === undefined ? { uri: 'file:///tmp/original.jpg', width: 4000, height: 3000 } : picked;
  let counter = 0;
  const platform: jest.Mocked<PhotoPlatform> = {
    requestCameraPermission: jest.fn(async () => cameraGranted),
    launchCamera: jest.fn(async () => image),
    launchLibrary: jest.fn(async () => image),
    resizeAndSave: jest.fn(async (_source, _size, fileName) => `file:///photos/${fileName}`),
    deleteFile: jest.fn(async (_path: string) => undefined),
    newId: jest.fn(() => `photo-${++counter}`),
  };
  return platform;
}
