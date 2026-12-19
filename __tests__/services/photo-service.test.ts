import { createPhotoService } from '@/services/photo-service';

import { createFakePhotoPlatform } from '../helpers/fake-photo-platform';

describe('Item photos', () => {
  it('Take a photo: with camera access the photo and a thumbnail are stored', async () => {
    const platform = createFakePhotoPlatform();
    const result = await createPhotoService(platform).takePhoto();

    expect(result).toEqual({
      status: 'ok',
      photoPath: 'file:///photos/photo-1.jpg',
      thumbnailPath: 'file:///photos/photo-1-thumb.jpg',
    });
    expect(platform.launchCamera).toHaveBeenCalledTimes(1);
  });

  it('Camera permission denied: no photo is taken and the camera is never opened', async () => {
    const platform = createFakePhotoPlatform({ cameraGranted: false });
    const result = await createPhotoService(platform).takePhoto();

    expect(result).toEqual({ status: 'permission_denied' });
    expect(platform.launchCamera).not.toHaveBeenCalled();
    expect(platform.resizeAndSave).not.toHaveBeenCalled();
  });

  it('Camera permission denied: the user can still choose a photo from the library', async () => {
    const platform = createFakePhotoPlatform({ cameraGranted: false });
    const service = createPhotoService(platform);

    expect(await service.takePhoto()).toEqual({ status: 'permission_denied' });
    expect(await service.choosePhoto()).toMatchObject({ status: 'ok' });
    expect(platform.requestCameraPermission).toHaveBeenCalledTimes(1);
  });

  it('a cancelled camera or library pick stores nothing', async () => {
    const platform = createFakePhotoPlatform({ picked: null });
    const service = createPhotoService(platform);

    expect(await service.takePhoto()).toEqual({ status: 'cancelled' });
    expect(await service.choosePhoto()).toEqual({ status: 'cancelled' });
    expect(platform.resizeAndSave).not.toHaveBeenCalled();
  });

  it('deletes stored photo files and skips missing paths', async () => {
    const platform = createFakePhotoPlatform();
    await createPhotoService(platform).deletePhotos(['a.jpg', null, 'b.jpg']);
    expect(platform.deleteFile.mock.calls).toEqual([['a.jpg'], ['b.jpg']]);
  });
});

describe('Photo storage size', () => {
  it('Large photo: a 4000 px photo is stored at most 1600 px and its thumbnail at most 300 px', async () => {
    const platform = createFakePhotoPlatform();
    await createPhotoService(platform).choosePhoto();

    const [full, thumb] = platform.resizeAndSave.mock.calls;
    expect(full[0]).toBe('file:///tmp/original.jpg');
    expect(full[1]).toEqual({ width: 1600, height: 1200 });
    expect(thumb[1]).toEqual({ width: 300, height: 225 });
  });

  it('keeps the original uri as the source for both sizes, so the thumbnail is not a re-compressed copy', async () => {
    const platform = createFakePhotoPlatform();
    await createPhotoService(platform).takePhoto();
    expect(platform.resizeAndSave.mock.calls.map(([source]) => source)).toEqual([
      'file:///tmp/original.jpg',
      'file:///tmp/original.jpg',
    ]);
  });
});
