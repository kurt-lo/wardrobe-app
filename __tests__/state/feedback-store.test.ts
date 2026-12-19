import { saveRecentWearDays } from '@/data/recent-wear-settings';
import type { NewItem } from '@/data/item-repository';
import { currentOutfit } from '@/state/feedback-store';

import { createTestApp, TEST_NOW, type TestAppOptions } from '../helpers/test-app';

const TODAY = '2026-06-15';

/** A closet whose best outfit is predictable: ids sort top-a, bottom-1, shoes-1, with a spare top. */
async function setup(options: TestAppOptions = {}, spareTop = true) {
  const app = await createTestApp(undefined, options);
  const make = (item: NewItem) => app.repositories.items.create(item);
  const topA = await make({ name: 'Blue tee', category: 'top', color: 'blue' });
  const topB = spareTop ? await make({ name: 'Grey tee', category: 'top', color: 'gray' }) : null;
  const bottom = await make({ name: 'Black jeans', category: 'bottom', color: 'black' });
  const shoes = await make({ name: 'Brown boots', category: 'shoes', color: 'brown' });
  await app.closet.getState().load();
  return { ...app, topA, topB, bottom, shoes };
}

const shownNames = (app: Awaited<ReturnType<typeof setup>>) =>
  currentOutfit(app.feedback.getState())?.items.map((item) => item.name) ?? [];

describe('Outfit actions', () => {
  it('suggests an outfit and says weather was not used when there is none', async () => {
    const app = await setup();

    await app.feedback.getState().suggest();

    expect(shownNames(app)).toEqual(['Blue tee', 'Black jeans', 'Brown boots']);
    expect(app.feedback.getState().result).toMatchObject({ kind: 'ok', weatherUsed: false });
  });

  it('uses the current weather when there is some', async () => {
    const app = await setup({ weather: { temperatureC: 18, rainProbability: 0 } });
    await app.feedback.getState().suggest();
    expect(app.feedback.getState().result).toMatchObject({ weatherUsed: true });
  });

  it('Save favorite: the suggested outfit appears in the favorites list', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();

    await app.feedback.getState().saveFavorite();

    const { favorites, notice } = app.feedback.getState();
    expect(favorites).toHaveLength(1);
    expect(favorites[0].isFavorite).toBe(true);
    expect(favorites[0].items.map((item) => item.name)).toEqual([
      'Blue tee',
      'Black jeans',
      'Brown boots',
    ]);
    expect(notice).toBe('Saved to favorites.');
  });

  it('Save favorite: saving the same outfit twice stores it and its liked rating once', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();

    await app.feedback.getState().saveFavorite();
    await app.feedback.getState().saveFavorite();

    expect(app.feedback.getState().favorites).toHaveLength(1);
    expect(app.feedback.getState().ratings.filter((r) => r.value === 'liked')).toHaveLength(1);
    expect(await app.repositories.outfits.list()).toHaveLength(1);
  });

  it('Save favorite: a favorite can be removed again', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();
    await app.feedback.getState().saveFavorite();
    const [favorite] = app.feedback.getState().favorites;

    await app.feedback.getState().removeFavorite(favorite.id);

    expect(app.feedback.getState().favorites).toEqual([]);
  });

  it('Log as worn: a worn rating is recorded for today and each item last worn date is updated', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();
    const wornIds = currentOutfit(app.feedback.getState())?.items.map((item) => item.id) ?? [];

    await app.feedback.getState().logWorn();

    const [rating] = app.feedback.getState().ratings;
    expect(rating).toMatchObject({ value: 'worn', ratedOn: TODAY });
    expect([...rating.itemIds].sort()).toEqual([...wornIds].sort());
    for (const item of app.closet.getState().items) {
      expect(item.lastWornOn).toBe(wornIds.includes(item.id) ? TODAY : null);
    }
    expect(app.feedback.getState().notice).toBe('Logged as worn today.');
  });

  it('Log as worn: the next suggestion avoids what was just worn when alternatives exist', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();

    await app.feedback.getState().logWorn();

    expect(shownNames(app)).toContain('Grey tee');
    expect(shownNames(app)).not.toContain('Blue tee');
  });

  it('Log as worn: with no alternatives the same outfit is still shown, marked as recently worn', async () => {
    const app = await setup({}, false);
    await app.feedback.getState().suggest();

    await app.feedback.getState().logWorn();

    expect(shownNames(app)).toEqual(['Blue tee', 'Black jeans', 'Brown boots']);
    expect(currentOutfit(app.feedback.getState())?.includesRecentlyWorn).toBe(true);
  });

  it('Log as worn: the recent-wear window is configurable and a shorter one lets items return sooner', async () => {
    const app = await setup();
    await saveRecentWearDays(app.repositories.settings, 0); // only items worn today are held back
    await app.feedback.getState().suggest();
    await app.feedback.getState().logWorn();
    expect(shownNames(app)).toContain('Grey tee');

    app.clock.now = new Date(2026, 5, 16, 12); // the next day
    await app.feedback.getState().suggest();

    expect(shownNames(app)).toContain('Blue tee');
  });

  it('Reject: a disliked rating is recorded and a different outfit is shown', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();
    const first = currentOutfit(app.feedback.getState());

    await app.feedback.getState().reject();

    const next = currentOutfit(app.feedback.getState());
    expect(next?.key).not.toBe(first?.key);
    expect(shownNames(app)).toContain('Grey tee');
    expect(app.feedback.getState().ratings[0]).toMatchObject({ value: 'disliked', ratedOn: TODAY });
    expect(app.feedback.getState().rejected.has(first?.key ?? '')).toBe(true);
  });

  it('Reject: the next outfit is the next-highest scoring one that was not rejected', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();
    const result = app.feedback.getState().result;
    if (result?.kind !== 'ok') throw new Error('expected outfits');
    const expectedNext = result.outfits[1].items.map((item) => item.name);

    await app.feedback.getState().reject();

    expect(shownNames(app)).toEqual(expectedNext);
  });

  it('Reject: when every outfit has been rejected the user is told so', async () => {
    const app = await setup({}, false);
    await app.feedback.getState().suggest();

    await app.feedback.getState().reject();

    expect(app.feedback.getState().result).toMatchObject({
      kind: 'no_valid_outfit',
      reason: 'all_rejected',
    });
  });

  it('a fresh request forgets earlier rejections', async () => {
    const app = await setup({}, false);
    await app.feedback.getState().suggest();
    await app.feedback.getState().reject();

    await app.feedback.getState().suggest();

    expect(app.feedback.getState().result?.kind).toBe('ok');
    expect(app.feedback.getState().rejected.size).toBe(0);
  });

  it('actions on the same suggestion share one stored outfit', async () => {
    const app = await setup({}, false);
    await app.feedback.getState().suggest();

    await app.feedback.getState().saveFavorite();
    await app.feedback.getState().logWorn();

    expect(await app.repositories.outfits.list()).toHaveLength(1);
  });

  it('actions do nothing before an outfit has been suggested', async () => {
    const app = await setup();

    await app.feedback.getState().saveFavorite();
    await app.feedback.getState().logWorn();
    await app.feedback.getState().reject();

    expect(app.feedback.getState().ratings).toEqual([]);
    expect(await app.repositories.outfits.list()).toEqual([]);
  });

  it('reports why there is no outfit instead of an empty result', async () => {
    const app = await createTestApp();
    await app.feedback.getState().suggest();
    expect(app.feedback.getState().result).toMatchObject({ kind: 'no_valid_outfit' });
    expect(currentOutfit(app.feedback.getState())).toBeNull();
  });

  it('suggests for the chosen occasion', async () => {
    const app = await setup();
    await app.repositories.items.update(app.topA.id, { formality: 'workout' });
    await app.closet.getState().load();
    app.feedback.getState().setOccasion('formal');

    await app.feedback.getState().suggest();

    expect(app.feedback.getState().occasion).toBe('formal');
    expect(app.feedback.getState().result).toMatchObject({ kind: 'no_valid_outfit' });
  });
});

describe('Ratings with context', () => {
  it('Rating stored: liking an outfit at 12 °C for work stores the value, items, temperature, occasion and date', async () => {
    const app = await setup({ weather: { temperatureC: 12, rainProbability: 20 } });
    app.feedback.getState().setOccasion('work');
    await app.feedback.getState().suggest();
    const itemIds = currentOutfit(app.feedback.getState())?.items.map((item) => item.id) ?? [];

    await app.feedback.getState().saveFavorite();

    const [rating] = app.feedback.getState().ratings;
    expect(rating).toMatchObject({
      value: 'liked',
      context: { temperatureC: 12, rainProbability: 20, occasion: 'work' },
      ratedOn: TODAY,
    });
    expect([...rating.itemIds].sort()).toEqual([...itemIds].sort());
  });

  it('stores empty context when there is no weather and no occasion', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();

    await app.feedback.getState().logWorn();

    expect(app.feedback.getState().ratings[0].context).toEqual({
      temperatureC: null,
      rainProbability: null,
      occasion: null,
    });
  });

  it('uses the date on the clock when the rating is made', async () => {
    const app = await setup({ now: new Date(2026, 0, 31, 23, 30) });
    await app.feedback.getState().suggest();
    await app.feedback.getState().logWorn();
    expect(app.feedback.getState().ratings[0].ratedOn).toBe('2026-01-31');
  });
});

describe('Rating history view', () => {
  it('lists past ratings, newest first, including worn outfits', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();
    await app.feedback.getState().logWorn();
    app.clock.now = new Date(2026, 5, 17, 12);
    await app.feedback.getState().suggest();
    await app.feedback.getState().reject();

    await app.feedback.getState().loadHistory();

    const { ratings } = app.feedback.getState();
    expect(ratings.map((r) => [r.value, r.ratedOn])).toEqual([
      ['disliked', '2026-06-17'],
      ['worn', TODAY],
    ]);
  });

  it('keeps past outfits readable after an item is deleted', async () => {
    const app = await setup({}, false);
    await app.feedback.getState().suggest();
    await app.feedback.getState().logWorn();
    await app.closet.getState().deleteItem(app.topA.id);

    await app.feedback.getState().loadHistory();

    const { ratings, historyOutfits } = app.feedback.getState();
    const outfit = historyOutfits[ratings[0].outfitId ?? ''];
    expect(outfit.items.map((item) => item.name)).toEqual([
      'Blue tee',
      'Black jeans',
      'Brown boots',
    ]);
  });

  it('Delete rating: after deleting a disliked rating the preference profile no longer includes it', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();
    const rejectedTop = currentOutfit(app.feedback.getState())?.items[0];
    await app.feedback.getState().reject();
    const key = `item:${rejectedTop?.id}`;
    expect(app.feedback.getState().getProfile()[key]).toBeLessThan(0);
    const [rating] = app.feedback.getState().ratings;

    await app.feedback.getState().deleteRating(rating.id);

    expect(app.feedback.getState().ratings).toEqual([]);
    expect(app.feedback.getState().getProfile()[key]).toBeUndefined();
  });

  it('Delete rating: later suggestions no longer rank the item lower', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();
    await app.feedback.getState().reject(); // dislikes the Blue tee outfit
    await app.feedback.getState().suggest(); // a fresh request, but the dislike still counts
    expect(shownNames(app)).toContain('Grey tee');

    const [rating] = app.feedback.getState().ratings;
    await app.feedback.getState().deleteRating(rating.id);
    await app.feedback.getState().suggest();

    expect(shownNames(app)).toEqual(['Blue tee', 'Black jeans', 'Brown boots']);
  });

  it('deleting a rating before any suggestion does not create one', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();
    await app.feedback.getState().logWorn();
    const fresh = await setup();
    await fresh.repositories.ratings.create({
      value: 'liked',
      itemIds: [],
      context: { temperatureC: null, rainProbability: null, occasion: null },
      ratedOn: TODAY,
    });
    await fresh.feedback.getState().load();
    const [rating] = fresh.feedback.getState().ratings;

    await fresh.feedback.getState().deleteRating(rating.id);

    expect(fresh.feedback.getState().result).toBeNull();
  });
});

describe('Preference profile (store)', () => {
  it('No ratings yet: the profile is neutral', async () => {
    const app = await setup();
    expect(app.feedback.getState().getProfile()).toEqual({});
  });

  it('keeps the same profile until ratings, items or the date change', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();
    await app.feedback.getState().reject();

    const first = app.feedback.getState().getProfile();
    expect(app.feedback.getState().getProfile()).toBe(first); // cached

    app.clock.now = new Date(TEST_NOW.getTime() + 24 * 60 * 60 * 1000);
    const nextDay = app.feedback.getState().getProfile();
    expect(nextDay).not.toBe(first); // the date changed, so ratings decay
    const [key] = Object.keys(first);
    expect(Math.abs(nextDay[key])).toBeLessThan(Math.abs(first[key]));

    await app.feedback.getState().reject();
    expect(app.feedback.getState().getProfile()).not.toBe(nextDay);
  });

  it('Repeated dislikes: after rejecting an outfit, later requests rank its top lower', async () => {
    const app = await setup();
    await app.feedback.getState().suggest();
    const disliked = shownNames(app)[0];
    await app.feedback.getState().reject();

    app.clock.now = new Date(2026, 5, 16, 12);
    await app.feedback.getState().suggest();

    expect(shownNames(app)[0]).not.toBe(disliked);
    expect(app.feedback.getState().ratings).toHaveLength(1);
  });
});
