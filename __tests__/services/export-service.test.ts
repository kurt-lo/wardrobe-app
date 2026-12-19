import { strFromU8 } from 'fflate';

import { createRepositories } from '@/data';
import { migrate } from '@/data/migrations';
import { createExportService } from '@/services/export-service';

import { archiveJson, createFakeArchivePlatform, readArchive } from '../helpers/fake-export';
import { SECRET_KEY } from '../helpers/fake-ai';
import { createTestContext, createTestDatabase } from '../helpers/test-database';

const START = new Date(2026, 5, 15, 12, 0, 0);

async function setup(platformOptions: Parameters<typeof createFakeArchivePlatform>[0] = {}) {
  const db = createTestDatabase();
  await migrate(db);
  const { newId, now } = createTestContext(db);
  const repositories = createRepositories(db, { newId, now });
  const platform = createFakeArchivePlatform(platformOptions);
  const onExported = jest.fn(async (_startedAt: Date) => undefined);
  const service = createExportService({
    source: repositories,
    platform,
    userId: 'local-user',
    now: () => START,
    onExported,
  });
  return { repositories, platform, service, onExported };
}

async function addItem(
  repositories: Awaited<ReturnType<typeof setup>>['repositories'],
  name: string,
  photo?: string,
) {
  return repositories.items.create({
    name,
    category: 'top',
    color: 'white',
    photoPath: photo ?? null,
    thumbnailPath: photo ? photo.replace('.jpg', '-t.jpg') : null,
  });
}

describe('Manual export', () => {
  it('Export: creates an archive with a JSON file and all photos, and opens the share sheet', async () => {
    const { repositories, platform, service } = await setup({
      files: {
        'file:///photos/a.jpg': [1, 2, 3],
        'file:///photos/a-t.jpg': [4, 5],
        'file:///photos/b.jpg': [6],
        'file:///photos/b-t.jpg': [7],
      },
    });
    await addItem(repositories, 'Tee', 'file:///photos/a.jpg');
    await addItem(repositories, 'Jeans', 'file:///photos/b.jpg');
    await addItem(repositories, 'Scarf');

    const result = await service.exportAll();

    expect(result).toEqual({ status: 'shared', photoCount: 4, missingPhotos: 0 });
    expect(platform.share).toHaveBeenCalledWith('file:///cache/wardrobe-export.zip');
    const archive = readArchive(platform);
    expect(Object.keys(archive).sort()).toEqual([
      'data.json',
      'photos/a-t.jpg',
      'photos/a.jpg',
      'photos/b-t.jpg',
      'photos/b.jpg',
    ]);
    expect([...archive['photos/a.jpg']]).toEqual([1, 2, 3]);
    expect([...archive['photos/b-t.jpg']]).toEqual([7]);
  });

  it('Export: the JSON holds every item and points each photo at its place in the archive', async () => {
    const { repositories, platform, service } = await setup({
      files: { 'file:///photos/a.jpg': [1], 'file:///photos/a-t.jpg': [2] },
    });
    await addItem(repositories, 'Tee', 'file:///photos/a.jpg');
    await addItem(repositories, 'Scarf');

    await service.exportAll();

    const data = archiveJson(platform);
    expect(data.items).toHaveLength(2);
    const tee = data.items.find((item) => item.name === 'Tee');
    expect(tee?.photoPath).toBe('photos/a.jpg');
    expect(tee?.thumbnailPath).toBe('photos/a-t.jpg');
  });

  it('Export: includes outfits, ratings, wear history and settings', async () => {
    const { repositories, platform, service } = await setup();
    const tee = await addItem(repositories, 'Tee');
    const outfit = await repositories.outfits.create({ occasion: 'work', itemIds: [tee.id] });
    await repositories.ratings.create({
      value: 'worn',
      outfitId: outfit.id,
      itemIds: [tee.id],
      context: { temperatureC: 12, rainProbability: 0, occasion: 'work' },
      ratedOn: '2026-06-01',
    });
    await repositories.items.update(tee.id, { lastWornOn: '2026-06-01' });
    await repositories.settings.set('cold_threshold_c', '8');

    await service.exportAll();

    const data = archiveJson(platform) as unknown as {
      items: { lastWornOn: string }[];
      outfits: { id: string }[];
      ratings: { value: string }[];
      settings: Record<string, string>;
    };
    expect(data.items[0].lastWornOn).toBe('2026-06-01');
    expect(data.outfits).toHaveLength(1);
    expect(data.ratings[0].value).toBe('worn');
    expect(data.settings).toEqual({ cold_threshold_c: '8' });
  });

  it('Key excluded: the archive does not contain the AI key, even if one is in settings', async () => {
    const { repositories, platform, service } = await setup({
      files: { 'file:///photos/a.jpg': [1], 'file:///photos/a-t.jpg': [2] },
    });
    await addItem(repositories, 'Tee', 'file:///photos/a.jpg');
    await repositories.settings.set('ai_api_key', SECRET_KEY);
    await repositories.settings.set('ai_daily_cap', '5');

    await service.exportAll();

    for (const [name, bytes] of Object.entries(readArchive(platform))) {
      expect(`${name} ${strFromU8(bytes)}`).not.toContain(SECRET_KEY);
    }
    expect(archiveJson(platform).settings).toEqual({ ai_daily_cap: '5' });
  });

  it('leaves out photos that cannot be read and says how many, without failing the export', async () => {
    const { repositories, platform, service } = await setup({
      files: { 'file:///photos/a.jpg': [1], 'file:///photos/a-t.jpg': [2] },
    });
    await addItem(repositories, 'Tee', 'file:///photos/a.jpg');
    await addItem(repositories, 'Gone', 'file:///photos/gone.jpg');

    const result = await service.exportAll();

    expect(result).toEqual({ status: 'shared', photoCount: 2, missingPhotos: 2 });
    const photos = Object.keys(readArchive(platform)).filter((name) => name.startsWith('photos/'));
    expect(photos.sort()).toEqual(['photos/a-t.jpg', 'photos/a.jpg']);
    const gone = archiveJson(platform).items.find((item) => item.photoPath === null);
    expect(gone).toBeDefined();
    expect(gone?.thumbnailPath).toBeNull();
  });

  it('exports an empty closet as a valid archive', async () => {
    const { platform, service } = await setup();

    expect((await service.exportAll()).status).toBe('shared');

    expect(Object.keys(readArchive(platform))).toEqual(['data.json']);
    expect(archiveJson(platform).items).toEqual([]);
  });

  it('names the archive after the date', async () => {
    const { platform, service } = await setup();
    await service.exportAll();
    expect(platform.createArchive).toHaveBeenCalledWith('wardrobe-export-2026-06-15.zip');
  });

  it('records the export, stamped with the time it started, once the share sheet has opened', async () => {
    const { platform, service, onExported } = await setup();
    platform.share.mockImplementation(async () => {
      expect(onExported).not.toHaveBeenCalled();
      return 'shared';
    });

    await service.exportAll();

    expect(onExported).toHaveBeenCalledWith(START);
  });

  it('does not count as an export when sharing is not available on the device', async () => {
    const { service, onExported } = await setup({ sharing: 'unavailable' });
    expect(await service.exportAll()).toEqual({ status: 'unavailable' });
    expect(onExported).not.toHaveBeenCalled();
  });

  it('fails cleanly and removes the half-written file when writing fails', async () => {
    const { repositories, platform, service, onExported } = await setup({
      files: { 'file:///photos/a.jpg': [1], 'file:///photos/a-t.jpg': [2] },
    });
    await addItem(repositories, 'Tee', 'file:///photos/a.jpg');
    platform.failWrites();

    expect(await service.exportAll()).toEqual({ status: 'failed' });
    expect(platform.archiveFile.discard).toHaveBeenCalledTimes(1);
    expect(platform.share).not.toHaveBeenCalled();
    expect(onExported).not.toHaveBeenCalled();
  });

  it('fails cleanly when the data cannot be read', async () => {
    const { repositories, service, onExported } = await setup();
    jest.spyOn(repositories.items, 'list').mockRejectedValue(new Error('database is locked'));

    expect(await service.exportAll()).toEqual({ status: 'failed' });
    expect(onExported).not.toHaveBeenCalled();
  });

  it('fails when the share sheet cannot be opened', async () => {
    const { platform, service, onExported } = await setup();
    platform.share.mockRejectedValue(new Error('no activity'));

    expect(await service.exportAll()).toEqual({ status: 'failed' });
    expect(onExported).not.toHaveBeenCalled();
  });

  it('reads photos one at a time, writing each before reading the next', async () => {
    const { repositories, platform, service } = await setup({
      files: {
        'file:///photos/a.jpg': [1],
        'file:///photos/a-t.jpg': [2],
        'file:///photos/b.jpg': [3],
        'file:///photos/b-t.jpg': [4],
      },
    });
    await addItem(repositories, 'Tee', 'file:///photos/a.jpg');
    await addItem(repositories, 'Jeans', 'file:///photos/b.jpg');
    const order: string[] = [];
    const read = platform.readFile.getMockImplementation();
    platform.readFile.mockImplementation(async (path) => {
      order.push(`read ${path.split('/').pop()}`);
      return read!(path);
    });
    const archive = await platform.createArchive('x');
    jest.spyOn(archive, 'write').mockImplementation(async () => {
      order.push('write');
    });
    platform.createArchive.mockResolvedValue(archive);

    await service.exportAll();

    // A write comes between reads, so photos are not all held in memory at once.
    const reads = order
      .map((entry, index) => (entry.startsWith('read') ? index : -1))
      .filter((i) => i >= 0);
    for (let i = 1; i < reads.length; i += 1) {
      expect(order.slice(reads[i - 1] + 1, reads[i])).toContain('write');
    }
  });
});

describe('Export format versioning', () => {
  it('Version present: the JSON states its format version and the owner', async () => {
    const { platform, service } = await setup();
    await service.exportAll();

    const data = archiveJson(platform);
    expect(data.formatVersion).toBe(1);
    expect(data.userId).toBe('local-user');
    expect(data.exportedAt).toBe(START.toISOString());
  });
});
