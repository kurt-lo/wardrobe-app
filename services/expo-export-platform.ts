import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { ArchivePlatform } from './export-service';

export const ARCHIVE_MIME_TYPE = 'application/zip';

export function createExpoArchivePlatform(): ArchivePlatform {
  return {
    async readFile(path) {
      return new File(path).bytes();
    },

    async createArchive(name) {
      // The cache folder is cleared by the system when space is needed, so old exports do not pile up.
      const file = new File(Paths.cache, name);
      if (file.exists) file.delete();
      file.create();
      const handle = file.open();
      let open = true;
      const closeHandle = () => {
        if (open) handle.close();
        open = false;
      };
      return {
        write: (chunk) => handle.writeBytes(chunk),
        async close() {
          closeHandle();
          return file.uri;
        },
        async discard() {
          closeHandle();
          if (file.exists) file.delete();
        },
      };
    },

    async share(uri) {
      if (!(await Sharing.isAvailableAsync())) return 'unavailable';
      await Sharing.shareAsync(uri, {
        mimeType: ARCHIVE_MIME_TYPE,
        UTI: 'public.zip-archive',
        dialogTitle: 'Export your wardrobe',
      });
      return 'shared';
    },
  };
}
