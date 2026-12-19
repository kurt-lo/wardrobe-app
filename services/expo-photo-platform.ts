import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import type { Dimensions } from '@/domain/photo-sizing';

import type { PhotoPlatform, PickedImage } from './photo-service';

const PHOTO_DIRECTORY = 'photos';
const JPEG_QUALITY = 0.8;

function toPicked(result: ImagePicker.ImagePickerResult): PickedImage | null {
  if (result.canceled || result.assets.length === 0) return null;
  const { uri, width, height } = result.assets[0];
  return { uri, width, height };
}

export function createExpoPhotoPlatform(): PhotoPlatform {
  return {
    async requestCameraPermission() {
      const response = await ImagePicker.requestCameraPermissionsAsync();
      return response.granted;
    },
    async launchCamera() {
      return toPicked(await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 }));
    },
    async launchLibrary() {
      return toPicked(
        await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 }),
      );
    },
    async resizeAndSave(sourceUri: string, size: Dimensions, fileName: string) {
      const context = ImageManipulator.manipulate(sourceUri);
      context.resize(size);
      const image = await context.renderAsync();
      const rendered = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });

      const directory = new Directory(Paths.document, PHOTO_DIRECTORY);
      directory.create({ intermediates: true, idempotent: true });
      const temporary = new File(rendered.uri);
      const destination = new File(directory, fileName);
      await temporary.copy(destination);
      temporary.delete();
      return destination.uri;
    },
    async deleteFile(path: string) {
      const file = new File(path);
      if (file.exists) file.delete();
    },
    newId: randomUUID,
  };
}
