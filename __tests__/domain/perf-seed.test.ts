import { strFromU8, unzlibSync, zlibSync } from 'fflate';

import { buildPng, perfSeedItem, thumbnailVariant, variantColor } from '@/domain/perf-seed';

describe('performance test data', () => {
  it('makes the same item for the same index, and different items for different indexes', () => {
    expect(perfSeedItem(7)).toEqual(perfSeedItem(7));
    expect(perfSeedItem(7).name).toBe('Test item 0008');
    expect(new Set(Array.from({ length: 1000 }, (_, i) => perfSeedItem(i).name)).size).toBe(1000);
  });

  it('spreads items over categories, seasons and formalities', () => {
    const items = Array.from({ length: 200 }, (_, i) => perfSeedItem(i));
    expect(new Set(items.map((i) => i.category)).size).toBe(5);
    expect(new Set(items.flatMap((i) => i.seasons)).size).toBe(4);
    expect(new Set(items.map((i) => i.formality)).size).toBe(4);
    expect(new Set(items.map((i) => i.color)).size).toBeGreaterThan(5);
  });

  it('cycles through the thumbnail variants', () => {
    expect([0, 1, 23, 24, 25].map((i) => thumbnailVariant(i, 24))).toEqual([0, 1, 23, 0, 1]);
  });

  it('gives each variant its own color', () => {
    const colors = Array.from({ length: 24 }, (_, v) => variantColor(v, 24).join(','));
    expect(new Set(colors).size).toBe(24);
    for (const rgb of colors.map((c) => c.split(',').map(Number))) {
      expect(rgb.every((c) => c >= 0 && c <= 255)).toBe(true);
    }
  });

  it('builds a valid solid-color PNG', () => {
    const png = buildPng(5, 3, [10, 20, 30], (raw) => zlibSync(raw));
    const view = new DataView(png.buffer);
    expect([...png.slice(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    // IHDR: width, height, 8-bit RGB.
    expect(strFromU8(png.slice(12, 16))).toBe('IHDR');
    expect(view.getUint32(16)).toBe(5);
    expect(view.getUint32(20)).toBe(3);
    expect([png[24], png[25]]).toEqual([8, 2]);

    // IDAT holds three rows, each a zero filter byte then five RGB pixels.
    const idatLength = view.getUint32(33);
    expect(strFromU8(png.slice(37, 41))).toBe('IDAT');
    const raw = unzlibSync(png.slice(41, 41 + idatLength));
    expect(raw.length).toBe(3 * (1 + 5 * 3));
    expect([...raw.slice(0, 4)]).toEqual([0, 10, 20, 30]);
    expect(raw.filter((_, i) => i % 16 === 0).every((b) => b === 0)).toBe(true);
  });

  it('ends with the standard IEND chunk, so its checksum is correct', () => {
    const png = buildPng(2, 2, [0, 0, 0], (raw) => zlibSync(raw));
    // A PNG always ends with the same 12 bytes: length 0, "IEND", CRC AE 42 60 82.
    expect([...png.slice(-12)]).toEqual([
      0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
    ]);
  });

  it('writes correct checksums on the header chunk too', () => {
    const png = buildPng(1, 1, [1, 2, 3], (raw) => zlibSync(raw));
    // The CRC of the IHDR chunk for a 1x1 8-bit RGB image is well known: 90 77 53 DE.
    expect([...png.slice(29, 33)]).toEqual([0x90, 0x77, 0x53, 0xde]);
  });
});
