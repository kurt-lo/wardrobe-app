import type { Category, Formality, Season } from './closet-types';

/** Fields of a generated test item. The thumbnail is added by the caller. */
export interface PerfSeedItem {
  name: string;
  category: Category;
  color: string;
  seasons: Season[];
  formality: Formality;
  tags: string[];
}

const CATEGORIES: readonly Category[] = ['top', 'bottom', 'shoes', 'outerwear', 'dress'];
const COLORS = [
  'black',
  'white',
  'gray',
  'navy',
  'beige',
  'brown',
  'green',
  'red',
  'blue',
  'olive',
];
const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];
const FORMALITIES: readonly Formality[] = ['workout', 'casual', 'smart_casual', 'formal'];

/** The same index always gives the same item, so a seeded closet is reproducible. */
export function perfSeedItem(index: number): PerfSeedItem {
  const category = CATEGORIES[index % CATEGORIES.length];
  const color = COLORS[(index * 3) % COLORS.length];
  return {
    name: `Test item ${String(index + 1).padStart(4, '0')}`,
    category,
    color,
    seasons: [SEASONS[index % SEASONS.length]],
    formality: FORMALITIES[index % FORMALITIES.length],
    tags: [`batch-${Math.floor(index / 100)}`],
  };
}

/** Which of the `variants` thumbnail files an item uses. */
export const thumbnailVariant = (index: number, variants: number): number => index % variants;

/** A solid color for each thumbnail variant, spread around the color wheel. */
export function variantColor(variant: number, variants: number): [number, number, number] {
  const hue = (variant / variants) * 6;
  const x = Math.round(255 * (1 - Math.abs((hue % 2) - 1)));
  const sector = Math.floor(hue) % 6;
  return [
    [255, x, 0],
    [x, 255, 0],
    [0, 255, x],
    [0, x, 255],
    [x, 0, 255],
    [255, 0, x],
  ][sector] as [number, number, number];
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i += 1) chunk[4 + i] = type.charCodeAt(i);
  chunk.set(data, 8);
  view.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
  return chunk;
}

/**
 * A solid-color PNG. `compress` turns the raw scanlines into the zlib stream a PNG stores, so the
 * pure code stays free of any compression library. The device turns the PNG into a JPEG thumbnail.
 */
export function buildPng(
  width: number,
  height: number,
  rgb: readonly [number, number, number],
  compress: (raw: Uint8Array) => Uint8Array,
): Uint8Array {
  const rowBytes = 1 + width * 3; // each row starts with a filter byte, 0 for none
  const raw = new Uint8Array(rowBytes * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) raw.set(rgb, y * rowBytes + 1 + x * 3);
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = 8; // bit depth
  header[9] = 2; // color type: RGB
  const parts = [
    Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a),
    pngChunk('IHDR', header),
    pngChunk('IDAT', compress(raw)),
    pngChunk('IEND', new Uint8Array(0)),
  ];
  const png = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    png.set(part, offset);
    offset += part.length;
  }
  return png;
}
