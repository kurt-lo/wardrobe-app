import { fitLongestSide, MAX_PHOTO_SIDE_PX, THUMBNAIL_SIDE_PX } from '@/domain/photo-sizing';

describe('Photo storage size', () => {
  it('Large photo: a 4000 px photo is stored at most 1600 px on its longest side', () => {
    expect(fitLongestSide(4000, 3000, MAX_PHOTO_SIDE_PX)).toEqual({ width: 1600, height: 1200 });
  });

  it('Large photo: a portrait photo is limited by its height', () => {
    expect(fitLongestSide(3000, 4000, MAX_PHOTO_SIDE_PX)).toEqual({ width: 1200, height: 1600 });
  });

  it('Large photo: thumbnails are at most 300 px on the longest side', () => {
    const { width, height } = fitLongestSide(4000, 3000, THUMBNAIL_SIDE_PX);
    expect(Math.max(width ?? 0, height ?? 0)).toBe(300);
  });

  it('never enlarges a small photo', () => {
    expect(fitLongestSide(800, 600, MAX_PHOTO_SIDE_PX)).toEqual({ width: 800, height: 600 });
  });

  it('keeps a photo that is exactly the limit', () => {
    expect(fitLongestSide(1600, 900, MAX_PHOTO_SIDE_PX)).toEqual({ width: 1600, height: 900 });
  });

  it('caps only the width when the source size is unknown', () => {
    expect(fitLongestSide(0, 0, MAX_PHOTO_SIDE_PX)).toEqual({ width: 1600 });
  });
});
