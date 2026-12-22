import { createRepositories } from '@/data';
import {
  APPEARANCE_MODE_KEY,
  loadAppearanceMode,
  saveAppearanceMode,
} from '@/data/appearance-settings';
import { migrate } from '@/data/migrations';
import { APPEARANCE_MODES } from '@/domain/appearance';

import { createTestDatabase } from '../helpers/test-database';

async function createSettings() {
  const db = createTestDatabase();
  await migrate(db);
  return createRepositories(db).settings;
}

describe('Appearance choice is remembered', () => {
  it('is system when nothing is saved', async () => {
    expect(await loadAppearanceMode(await createSettings())).toBe('system');
  });

  it.each(APPEARANCE_MODES)('saves and loads %s', async (mode) => {
    const settings = await createSettings();
    await saveAppearanceMode(settings, mode);
    expect(await loadAppearanceMode(settings)).toBe(mode);
  });

  it('Unrecognized stored choice: loads as system', async () => {
    const settings = await createSettings();
    await settings.set(APPEARANCE_MODE_KEY, 'sepia');
    expect(await loadAppearanceMode(settings)).toBe('system');
  });
});
