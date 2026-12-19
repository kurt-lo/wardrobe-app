import { createRepositories } from '@/data';
import { trackChanges } from '@/data/change-tracking';
import { dismissReminder, loadReminderState, markChanged, markExported } from '@/data/export-state';
import { migrate } from '@/data/migrations';

import { createTestContext, createTestDatabase } from '../helpers/test-database';

const AT = new Date('2026-06-15T12:00:00.000Z');

async function setup() {
  const db = createTestDatabase();
  await migrate(db);
  const { newId, now } = createTestContext(db);
  const plain = createRepositories(db, { newId, now });
  let clock = AT;
  const tracked = trackChanges(db, () => markChanged(plain.settings, clock));
  const repositories = createRepositories(tracked, { newId, now });
  return {
    db,
    plain,
    repositories,
    setClock: (date: Date) => {
      clock = date;
    },
    state: () => loadReminderState(plain.settings, 0),
  };
}

describe('Export reminders (bookkeeping)', () => {
  it('starts with nothing recorded', async () => {
    const { state } = await setup();
    expect(await state()).toEqual({
      lastExportAt: null,
      dataChangedAt: null,
      dismissedAt: null,
      itemCount: 0,
    });
  });

  it('records the export time, the change time and the dismissal separately', async () => {
    const { plain } = await setup();
    await markExported(plain.settings, new Date('2026-06-01T00:00:00.000Z'));
    await markChanged(plain.settings, new Date('2026-06-02T00:00:00.000Z'));
    await dismissReminder(plain.settings, new Date('2026-06-03T00:00:00.000Z'));

    expect(await loadReminderState(plain.settings, 12)).toEqual({
      lastExportAt: '2026-06-01T00:00:00.000Z',
      dataChangedAt: '2026-06-02T00:00:00.000Z',
      dismissedAt: '2026-06-03T00:00:00.000Z',
      itemCount: 12,
    });
  });
});

describe('Change tracking', () => {
  it('notes a change when an item is added, edited or deleted', async () => {
    const { repositories, plain, setClock, state } = await setup();

    const item = await repositories.items.create({ name: 'Tee', category: 'top', color: 'white' });
    expect((await state()).dataChangedAt).toBe(AT.toISOString());

    setClock(new Date('2026-06-16T00:00:00.000Z'));
    await repositories.items.update(item.id, { color: 'black' });
    expect((await state()).dataChangedAt).toBe('2026-06-16T00:00:00.000Z');

    setClock(new Date('2026-06-17T00:00:00.000Z'));
    await repositories.items.delete(item.id);
    expect((await state()).dataChangedAt).toBe('2026-06-17T00:00:00.000Z');
    expect(await plain.items.list()).toEqual([]);
  });

  it('notes a change when an outfit is saved, favorited or removed', async () => {
    const { repositories, setClock, state } = await setup();
    const item = await repositories.items.create({ name: 'Tee', category: 'top', color: 'white' });

    setClock(new Date('2026-06-16T00:00:00.000Z'));
    const outfit = await repositories.outfits.create({ occasion: null, itemIds: [item.id] });
    expect((await state()).dataChangedAt).toBe('2026-06-16T00:00:00.000Z');

    setClock(new Date('2026-06-17T00:00:00.000Z'));
    await repositories.outfits.setFavorite(outfit.id, true);
    expect((await state()).dataChangedAt).toBe('2026-06-17T00:00:00.000Z');

    setClock(new Date('2026-06-18T00:00:00.000Z'));
    await repositories.outfits.delete(outfit.id);
    expect((await state()).dataChangedAt).toBe('2026-06-18T00:00:00.000Z');
  });

  it('notes a change when a rating is added or deleted', async () => {
    const { repositories, setClock, state } = await setup();
    setClock(new Date('2026-06-16T00:00:00.000Z'));
    const rating = await repositories.ratings.create({
      value: 'worn',
      itemIds: [],
      context: { temperatureC: null, rainProbability: null, occasion: null },
      ratedOn: '2026-06-16',
    });
    expect((await state()).dataChangedAt).toBe('2026-06-16T00:00:00.000Z');

    setClock(new Date('2026-06-17T00:00:00.000Z'));
    await repositories.ratings.delete(rating.id);
    expect((await state()).dataChangedAt).toBe('2026-06-17T00:00:00.000Z');
  });

  it('No changes: settings, caches, AI usage and failed writes do not count as a change', async () => {
    const { repositories, state } = await setup();

    await repositories.settings.set('cold_threshold_c', '5');
    await repositories.weatherCache.save('1,2', {
      weather: { temperatureC: 1, rainProbability: 1 },
      fetchedAt: AT.toISOString(),
    });
    await repositories.aiUsage.tryConsume('2026-06-15', 3);
    await repositories.items.delete('missing'); // nothing was deleted
    await repositories.items.update('missing', { color: 'red' }); // nothing was updated

    expect((await state()).dataChangedAt).toBeNull();
  });

  it('passes reads and transactions through unchanged', async () => {
    const { repositories } = await setup();
    const item = await repositories.items.create({ name: 'Tee', category: 'top', color: 'white' });
    const outfit = await repositories.outfits.create({ occasion: 'work', itemIds: [item.id] });
    expect((await repositories.outfits.get(outfit.id))?.items).toHaveLength(1);
    expect(await repositories.items.list()).toHaveLength(1);
  });

  it('is told once per write that changed something', async () => {
    const db = createTestDatabase();
    await migrate(db);
    const onChange = jest.fn();
    const { newId, now } = createTestContext(db);
    const repositories = createRepositories(trackChanges(db, onChange), { newId, now });

    await repositories.items.create({ name: 'Tee', category: 'top', color: 'white' });

    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
