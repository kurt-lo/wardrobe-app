import { createRepositories } from '@/data';
import { migrate } from '@/data/migrations';
import { createAiStore } from '@/state/ai-store';

import { createMemoryKeyStore, SECRET_KEY } from '../helpers/fake-ai';
import { createTestContext, createTestDatabase } from '../helpers/test-database';

async function setup(initialKey: string | null = null) {
  const db = createTestDatabase();
  await migrate(db);
  const repositories = createRepositories(db, createTestContext(db));
  const keys = createMemoryKeyStore(initialKey);
  const store = createAiStore({ keys, settings: repositories.settings });
  return { store, keys, repositories };
}

describe('User-supplied AI key', () => {
  it('starts with AI off and the default cap', async () => {
    const { store } = await setup();
    await store.getState().load();
    expect(store.getState()).toMatchObject({ enabled: false, dailyCap: 10 });
  });

  it('is on when a key was stored earlier', async () => {
    const { store } = await setup(SECRET_KEY);
    await store.getState().load();
    expect(store.getState().enabled).toBe(true);
  });

  it('Key saved: the key goes to secure storage and AI features become available', async () => {
    const { store, keys } = await setup();

    const result = await store.getState().saveKey(`  ${SECRET_KEY}\n`);

    expect(result).toEqual({ ok: true });
    expect(keys.set).toHaveBeenCalledWith(SECRET_KEY);
    expect(store.getState().enabled).toBe(true);
  });

  it('Key saved: replaces an earlier key', async () => {
    const { store, keys } = await setup(SECRET_KEY);
    await store.getState().saveKey('another-key');
    expect(keys.set).toHaveBeenLastCalledWith('another-key');
    expect(await keys.get()).toBe('another-key');
  });

  it('does not save an empty key', async () => {
    const { store, keys } = await setup();

    const result = await store.getState().saveKey('   ');

    expect(result).toEqual({ ok: false, message: 'Enter your AI key first.' });
    expect(keys.set).not.toHaveBeenCalled();
    expect(store.getState().enabled).toBe(false);
  });

  it('Key removed: the key is deleted from secure storage and AI features turn off', async () => {
    const { store, keys } = await setup(SECRET_KEY);
    await store.getState().load();

    await store.getState().removeKey();

    expect(keys.remove).toHaveBeenCalledTimes(1);
    expect(await keys.get()).toBeNull();
    expect(store.getState().enabled).toBe(false);
  });

  it('never keeps the key itself in its state, in the database or in the console', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      jest.spyOn(console, method).mockImplementation(() => undefined),
    );
    const { store, repositories } = await setup();

    await store.getState().saveKey(SECRET_KEY);
    await store.getState().saveDailyCap('5');

    expect(JSON.stringify(store.getState())).not.toContain(SECRET_KEY);
    expect(JSON.stringify(await repositories.settings.getAll())).not.toContain(SECRET_KEY);
    const written = spies
      .flatMap((spy) => spy.mock.calls)
      .flat()
      .map(String)
      .join(' ');
    expect(written).not.toContain(SECRET_KEY);
    spies.forEach((spy) => spy.mockRestore());
  });
});

describe('Daily call cap (settings)', () => {
  it('saves a valid cap and keeps it across restarts', async () => {
    const { store, repositories } = await setup();

    expect(await store.getState().saveDailyCap('3')).toEqual({ valid: true, cap: 3 });
    expect(store.getState().dailyCap).toBe(3);

    const reopened = createAiStore({
      keys: createMemoryKeyStore(null),
      settings: repositories.settings,
    });
    await reopened.getState().load();
    expect(reopened.getState().dailyCap).toBe(3);
  });

  it('keeps the earlier cap when the new one is not valid', async () => {
    const { store } = await setup();
    await store.getState().saveDailyCap('3');

    const result = await store.getState().saveDailyCap('lots');

    expect(result.valid).toBe(false);
    expect(store.getState().dailyCap).toBe(3);
  });

  it('remembers whether the photo notice was accepted', async () => {
    const { store } = await setup();
    expect(await store.getState().hasAcceptedPhotoNotice()).toBe(false);
    await store.getState().acceptPhotoNotice();
    expect(await store.getState().hasAcceptedPhotoNotice()).toBe(true);
  });
});
