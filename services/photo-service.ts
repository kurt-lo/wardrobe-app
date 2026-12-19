import { fitLongestSide, MAX_PHOTO_SIDE_PX, THUMBNAIL_SIDE_PX } from '@/domain/photo-sizing';
import type { Dimensions } from '@/domain/photo-sizing';

export interface PickedImage {
  uri: string;
  width: number;
  height: number;
}

/** The device capabilities the photo service needs. Implemented with Expo modules in the app. */
export interface PhotoPlatform {
  /** True when the user grants (or has granted) camera access. */
  requestCameraPermission(): Promise<boolean>;
  /** Null when the user cancels. */
  launchCamera(): Promise<PickedImage | null>;
  /** Null when the user cancels. */
  launchLibrary(): Promise<PickedImage | null>;
  /** Resizes `sourceUri`, saves it to app storage under `fileName` and returns the stored path. */
  resizeAndSave(sourceUri: string, size: Dimensions, fileName: string): Promise<string>;
  /** Removes a stored file. Does nothing if it is already gone. */
  deleteFile(path: string): Promise<void>;
  newId(): string;
}

export type PhotoResult =
  | { status: 'ok'; photoPath: string; thumbnailPath: string }
  | { status: 'permission_denied' }
  | { status: 'cancelled' };

export interface PhotoService {
  takePhoto(): Promise<PhotoResult>;
  /** Library picking needs no camera permission. */
  choosePhoto(): Promise<PhotoResult>;
  deletePhotos(paths: readonly (string | null)[]): Promise<void>;
}

export function createPhotoService(platform: PhotoPlatform): PhotoService {
  async function store(picked: PickedImage | null): Promise<PhotoResult> {
    if (picked === null) return { status: 'cancelled' };
    const id = platform.newId();
    const photoPath = await platform.resizeAndSave(
      picked.uri,
      fitLongestSide(picked.width, picked.height, MAX_PHOTO_SIDE_PX),
      `${id}.jpg`,
    );
    const thumbnailPath = await platform.resizeAndSave(
      picked.uri,
      fitLongestSide(picked.width, picked.height, THUMBNAIL_SIDE_PX),
      `${id}-thumb.jpg`,
    );
    return { status: 'ok', photoPath, thumbnailPath };
  }

  return {
    async takePhoto() {
      if (!(await platform.requestCameraPermission())) return { status: 'permission_denied' };
      return store(await platform.launchCamera());
    },
    async choosePhoto() {
      return store(await platform.launchLibrary());
    },
    async deletePhotos(paths) {
      for (const path of paths) {
        if (path !== null) await platform.deleteFile(path);
      }
    },
  };
}
