import { strToU8, Zip, ZipDeflate, ZipPassThrough } from 'fflate';

/** Where finished zip bytes go. Written in order, a piece at a time. */
export interface ChunkSink {
  write(chunk: Uint8Array): Promise<void>;
}

export interface ZipWriter {
  /** Adds a compressed text file, such as the JSON. */
  addText(name: string, text: string): Promise<void>;
  /** Adds a file as it is, without compressing. For photos, which are already compressed. */
  addStored(name: string, bytes: Uint8Array): Promise<void>;
  /** Writes the end of the archive. */
  finish(): Promise<void>;
}

/**
 * Builds a zip and hands it to `sink` as it goes, so only the file being added is held in memory.
 * That keeps a large photo collection from having to fit in memory twice.
 */
export function createZipWriter(sink: ChunkSink): ZipWriter {
  const pending: Uint8Array[] = [];
  let failure: Error | null = null;
  const zip = new Zip((error, chunk) => {
    if (error) failure = error;
    else pending.push(chunk);
  });

  async function flush() {
    if (failure) throw failure;
    for (let chunk = pending.shift(); chunk !== undefined; chunk = pending.shift()) {
      await sink.write(chunk);
    }
  }

  return {
    async addText(name, text) {
      const entry = new ZipDeflate(name, { level: 6 });
      zip.add(entry);
      entry.push(strToU8(text), true);
      await flush();
    },
    async addStored(name, bytes) {
      const entry = new ZipPassThrough(name);
      zip.add(entry);
      entry.push(bytes, true);
      await flush();
    },
    async finish() {
      zip.end();
      await flush();
    },
  };
}
