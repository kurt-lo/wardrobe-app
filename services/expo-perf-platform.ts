import { zlibSync } from 'fflate';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { buildPng, variantColor } from '@/domain/perf-seed';

const THUMBNAIL_SIZE = 300;
const THUMBNAIL_FOLDER = 'perf-thumbnails';
const ATTEMPTS = 3;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Writes a solid-color PNG and renders it to a JPEG, retrying if the device cannot read it yet. */
async function renderJpeg(variant: number, variants: number): Promise<string> {
  const source = new File(Paths.cache, `perf-source-${variant}.png`);
  source.create({ overwrite: true });
  source.write(
    buildPng(THUMBNAIL_SIZE, THUMBNAIL_SIZE, variantColor(variant, variants), (raw) =>
      zlibSync(raw),
    ),
  );
  try {
    for (let attempt = 1; ; attempt += 1) {
      try {
        const image = await ImageManipulator.manipulate(source.uri).renderAsync();
        const rendered = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
        return rendered.uri;
      } catch (error) {
        if (attempt >= ATTEMPTS) throw error;
        await wait(150);
      }
    }
  } finally {
    source.delete();
  }
}

/** Makes real 300 px JPEG thumbnail files on the device, one per color variant. */
export async function makeExpoThumbnails(variants: number): Promise<string[]> {
  const folder = new Directory(Paths.document, THUMBNAIL_FOLDER);
  folder.create({ intermediates: true, idempotent: true });
  const paths: string[] = [];
  for (let variant = 0; variant < variants; variant += 1) {
    const destination = new File(folder, `thumb-${variant}.jpg`);
    if (destination.exists) destination.delete();
    new File(await renderJpeg(variant, variants)).copy(destination);
    paths.push(destination.uri);
  }
  return paths;
}
