import {
  buildExportData,
  EXPORT_FORMAT_VERSION,
  photoSources,
  planPhotoFiles,
} from '@/domain/export-format';

import { makeItem } from '../helpers/fake-ai';

const EXPORTED_AT = '2026-06-15T12:00:00.000Z';
const input = (over = {}) => ({
  userId: 'local-user',
  exportedAt: EXPORTED_AT,
  items: [makeItem('a')],
  outfits: [],
  ratings: [],
  settings: {},
  ...over,
});
const everything = (items: ReturnType<typeof makeItem>[]) =>
  new Map(photoSources(items).map((source) => [source, `photos/${source.split('/').pop()}`]));

describe('Export format versioning (data)', () => {
  it('Version present: states its format version, the owner and when it was made', () => {
    const data = buildExportData(input(), new Map());
    expect(EXPORT_FORMAT_VERSION).toBe(1);
    expect(data).toMatchObject({
      formatVersion: EXPORT_FORMAT_VERSION,
      userId: 'local-user',
      exportedAt: EXPORTED_AT,
    });
  });

  it('puts the version first so it is the first thing a reader sees', () => {
    const keys = Object.keys(buildExportData(input(), new Map()));
    expect(keys.slice(0, 3)).toEqual(['formatVersion', 'exportedAt', 'userId']);
  });
});

describe('Manual export (data)', () => {
  it('carries every item, outfit, rating and setting', () => {
    const items = [makeItem('a'), makeItem('b', { lastWornOn: '2026-06-01' })];
    const outfits = [
      {
        id: 'o1',
        userId: 'local-user',
        occasion: 'work',
        isFavorite: true,
        createdAt: EXPORTED_AT,
        items: [{ itemId: 'a', name: 'Tee', category: 'top' as const, color: 'blue' }],
      },
    ];
    const ratings = [
      {
        id: 'r1',
        userId: 'local-user',
        outfitId: 'o1',
        value: 'worn' as const,
        itemIds: ['a'],
        context: { temperatureC: 12, rainProbability: 10, occasion: 'work' },
        ratedOn: '2026-06-01',
        createdAt: EXPORTED_AT,
      },
    ];

    const data = buildExportData(
      input({ items, outfits, ratings, settings: { cold_threshold_c: '8' } }),
      new Map(),
    );

    expect(data.items.map((item) => item.id)).toEqual(['a', 'b']);
    expect(data.items[1].lastWornOn).toBe('2026-06-01');
    expect(data.outfits).toEqual(outfits);
    expect(data.ratings).toEqual(ratings);
    expect(data.settings).toEqual({ cold_threshold_c: '8' });
  });

  it('Export: points each item at its photo inside the archive', () => {
    const items = [makeItem('a')];
    const data = buildExportData(input({ items }), everything(items));
    expect(data.items[0].photoPath).toBe('photos/a.jpg');
    expect(data.items[0].thumbnailPath).toBe('photos/a-t.jpg');
  });

  it('does not point at a photo that could not be included', () => {
    const data = buildExportData(input(), new Map());
    expect(data.items[0].photoPath).toBeNull();
    expect(data.items[0].thumbnailPath).toBeNull();
  });

  it('keeps items without photos as they are', () => {
    const items = [makeItem('a', { photoPath: null, thumbnailPath: null })];
    expect(photoSources(items)).toEqual([]);
    const data = buildExportData(input({ items }), new Map());
    expect(data.items[0].photoPath).toBeNull();
  });

  it('Key excluded: leaves out anything in settings that looks like a secret', () => {
    const data = buildExportData(
      input({
        settings: {
          ai_api_key: 'sk-SECRET',
          openai_API_KEY: 'sk-SECRET-2',
          some_token: 'abc',
          wifi_password: 'pw',
          client_secret: 'cs',
          cold_threshold_c: '8',
        },
      }),
      new Map(),
    );
    expect(data.settings).toEqual({ cold_threshold_c: '8' });
    expect(JSON.stringify(data)).not.toContain('SECRET');
  });

  it('leaves out the export bookkeeping settings', () => {
    const data = buildExportData(
      input({
        settings: {
          last_export_at: EXPORTED_AT,
          data_changed_at: EXPORTED_AT,
          export_reminder_dismissed_at: EXPORTED_AT,
          ai_daily_cap: '5',
        },
      }),
      new Map(),
    );
    expect(data.settings).toEqual({ ai_daily_cap: '5' });
  });

  it('does not change the data it was given', () => {
    const items = [makeItem('a')];
    const before = JSON.stringify(items);
    buildExportData(input({ items }), everything(items));
    expect(JSON.stringify(items)).toBe(before);
  });
});

describe('planning the photo files', () => {
  it('lists each stored photo and thumbnail once', () => {
    const items = [
      makeItem('a'),
      makeItem('b', { photoPath: 'file:///photos/a.jpg', thumbnailPath: null }),
    ];
    expect(photoSources(items)).toEqual(['file:///photos/a.jpg', 'file:///photos/a-t.jpg']);
  });

  it('gives every photo its own name in the archive, even when file names repeat', () => {
    const plan = planPhotoFiles([
      'file:///one/photo.jpg',
      'file:///two/photo.jpg',
      'file:///three/photo.jpg',
      'file:///three/other.jpg',
    ]);
    expect([...plan.values()]).toEqual([
      'photos/photo.jpg',
      'photos/photo-2.jpg',
      'photos/photo-3.jpg',
      'photos/other.jpg',
    ]);
    expect(new Set(plan.values()).size).toBe(4);
  });

  it('keeps archive names safe whatever the stored path looks like', () => {
    const plan = planPhotoFiles([
      'file:///a/b/../../evil name?.jpg',
      'file:///x/%2e%2e%2fhack.jpg',
    ]);
    for (const name of plan.values()) {
      expect(name).toMatch(/^photos\/[A-Za-z0-9._-]+$/);
      expect(name).not.toContain('..');
    }
  });
});
