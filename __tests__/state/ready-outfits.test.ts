import type { Category, Formality } from '@/domain/closet-types';
import { READY_FOR_HOURS } from '@/state/feedback-store';

import { createMockAiProvider, SECRET_KEY } from '../helpers/fake-ai';
import { createTestApp, type TestApp, type TestAppOptions } from '../helpers/test-app';

type Piece = [name: string, category: Category, formality?: Formality];
const CLOSET: Piece[] = [
  ['Blue tee', 'top'],
  ['Grey tee', 'top'],
  ['Jeans', 'bottom'],
  ['Boots', 'shoes'],
];
const MILD = { temperatureC: 14, rainProbability: 20 };

async function appWith(pieces: Piece[], options: TestAppOptions = {}) {
  const app = await createTestApp(undefined, { weather: MILD, ...options });
  for (const [name, category, formality] of pieces) {
    await app.repositories.items.create({ name, category, color: 'black', formality });
  }
  await app.closet.getState().load();
  return app;
}

const feedback = (app: TestApp) => app.feedback.getState();
const outfits = (app: TestApp) => {
  const { result } = feedback(app);
  return result?.kind === 'ok' ? result.outfits : [];
};
const names = (app: TestApp) => outfits(app).map(({ items }) => items.map(({ name }) => name));

describe('Outfits ready without asking', () => {
  it('Outfits ready on opening: prepares them with the current weather', async () => {
    const app = await appWith(CLOSET);
    await feedback(app).prepare();
    expect(outfits(app)).toHaveLength(2);
    expect(feedback(app).weather).toEqual(MILD);
  });

  it('keeps the ready outfits, and the weather, when nothing changed', async () => {
    const app = await appWith(CLOSET);
    await feedback(app).prepare();
    const before = feedback(app).result;
    await feedback(app).prepare();
    expect(feedback(app).result).toBe(before);
    expect(app.weatherClient.fetchCurrent).toHaveBeenCalledTimes(1);
  });

  it('prepares only once when asked twice at the same time', async () => {
    const app = await appWith(CLOSET);
    await Promise.all([feedback(app).prepare(), feedback(app).prepare()]);
    expect(app.weatherClient.fetchCurrent).toHaveBeenCalledTimes(1);
  });

  it('Closet changed: a deleted item is no longer in any outfit', async () => {
    const app = await appWith(CLOSET);
    await feedback(app).prepare();
    const tee = app.closet.getState().items.find(({ name }) => name === 'Blue tee');
    await app.closet.getState().deleteItem(tee?.id ?? '');

    await feedback(app).prepare();

    expect(names(app)).toEqual([['Grey tee', 'Jeans', 'Boots']]);
  });

  it('New day: prepares again with current weather', async () => {
    const app = await appWith(CLOSET);
    await feedback(app).prepare();
    app.clock.now = new Date(2026, 5, 16, 0, 5);
    await feedback(app).prepare();
    expect(app.weatherClient.fetchCurrent).toHaveBeenCalledTimes(2);
  });

  it('prepares again once the outfits are a few hours old', async () => {
    const app = await appWith(CLOSET);
    await feedback(app).prepare();
    const start = app.clock.now.getTime();
    app.clock.now = new Date(start + (READY_FOR_HOURS * 60 - 1) * 60_000);
    await feedback(app).prepare();
    expect(app.weatherClient.fetchCurrent).toHaveBeenCalledTimes(1);

    app.clock.now = new Date(start + READY_FOR_HOURS * 3_600_000);
    await feedback(app).prepare();
    expect(app.weatherClient.fetchCurrent).toHaveBeenCalledTimes(2);
  });

  it('No automatic AI request: only a refresh asks the AI', async () => {
    const aiProvider = createMockAiProvider();
    const app = await appWith(CLOSET, { aiKey: SECRET_KEY, aiProvider });
    await feedback(app).prepare();
    await feedback(app).setOccasion('casual');
    await feedback(app).settleAi();
    expect(aiProvider.rankOutfits).not.toHaveBeenCalled();

    await feedback(app).suggest();
    await feedback(app).settleAi();
    expect(aiProvider.rankOutfits).toHaveBeenCalledTimes(1);
  });

  it('drops an AI answer that was made for another filter', async () => {
    const aiProvider = createMockAiProvider({
      delayMs: 20,
      ranking: { ranking: [{ outfit: '2', reason: 'Better.' }] },
    });
    const app = await appWith(CLOSET, { aiKey: SECRET_KEY, aiProvider });
    await feedback(app).suggest();
    await feedback(app).setOccasion('casual');
    await feedback(app).settleAi();
    expect(feedback(app)).toMatchObject({ aiStatus: 'idle', aiReasons: {} });
  });

  it('Empty closet: names what is missing without asking for the location', async () => {
    const app = await appWith([['Blue tee', 'top']]);
    await feedback(app).prepare();
    expect(feedback(app).result).toMatchObject({ kind: 'no_valid_outfit', missing: 'bottom' });
    expect(app.weather.getState().outcome).toBeNull();
    expect(app.weatherClient.fetchCurrent).not.toHaveBeenCalled();
  });

  it('gets outfits ready as soon as the closet can make one', async () => {
    const app = await appWith(CLOSET.slice(0, 3));
    await feedback(app).prepare();
    await app.repositories.items.create({ name: 'Boots', category: 'shoes', color: 'black' });
    await app.closet.getState().load();
    await feedback(app).prepare();
    expect(outfits(app)).toHaveLength(2);
    expect(feedback(app).weather).toEqual(MILD);
  });
});

describe('Filter outfits by occasion (store)', () => {
  it('Filter by occasion: shows outfits that suit it at once, and all of them again after', async () => {
    const app = await appWith([
      ['Gym tee', 'top', 'workout'],
      ['Gym shorts', 'bottom', 'workout'],
      ['Running shoes', 'shoes', 'workout'],
      ['Silk shirt', 'top', 'formal'],
      ['Trousers', 'bottom', 'formal'],
      ['Oxfords', 'shoes', 'formal'],
    ]);
    await feedback(app).prepare();
    expect(outfits(app)).toHaveLength(2);

    await feedback(app).setOccasion('formal');
    expect(names(app)).toEqual([['Silk shirt', 'Trousers', 'Oxfords']]);
    await feedback(app).setOccasion('workout');
    expect(names(app)).toEqual([['Gym tee', 'Gym shorts', 'Running shoes']]);
    await feedback(app).setOccasion(null);
    expect(outfits(app)).toHaveLength(2);
    expect(app.weatherClient.fetchCurrent).toHaveBeenCalledTimes(1);
  });
});

describe('Outfit actions on a chosen outfit', () => {
  it('Action on the opened outfit: rates that one, not the first', async () => {
    const app = await appWith(CLOSET);
    await feedback(app).prepare();
    const [, second] = outfits(app);

    await feedback(app).reject(second);

    expect(feedback(app).ratings[0]).toMatchObject({
      value: 'disliked',
      itemIds: second.items.map(({ id }) => id),
    });
    expect(outfits(app).map(({ key }) => key)).not.toContain(second.key);
  });

  it('Rejected today stays away: also after a restart, until a refresh or the next day', async () => {
    const app = await appWith(CLOSET);
    await feedback(app).prepare();
    const [first] = outfits(app);
    await feedback(app).reject(first);
    const keys = () => outfits(app).map(({ key }) => key);

    // A restart keeps only what is stored: the rating.
    app.feedback.setState({ result: null, rejected: new Set() });
    await feedback(app).prepare();
    expect(keys()).not.toContain(first.key);

    await feedback(app).suggest();
    expect(keys()).toContain(first.key);
  });
});
