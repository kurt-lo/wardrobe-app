import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { FavoritesList } from '@/components/favorites-list';
import { HomeNavigation } from '@/components/home-navigation';
import { OutfitSuggestion } from '@/components/outfit-suggestion';
import { RatingHistoryList } from '@/components/rating-history-list';

import { renderWithApp } from '../helpers/render-app';
import { createTestApp, type TestAppOptions } from '../helpers/test-app';

async function appWithCloset(options: TestAppOptions = {}, spareTop = true) {
  const app = await createTestApp(undefined, options);
  const make = (name: string, category: 'top' | 'bottom' | 'shoes', color: string) =>
    app.repositories.items.create({ name, category, color });
  await make('Blue tee', 'top', 'blue');
  if (spareTop) await make('Grey tee', 'top', 'gray');
  await make('Black jeans', 'bottom', 'black');
  await make('Brown boots', 'shoes', 'brown');
  await app.closet.getState().load();
  return app;
}

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

describe('Outfit actions (screen)', () => {
  it('asks for an outfit and shows its items, saying weather rules were skipped without weather', async () => {
    await renderWithApp(<OutfitSuggestion />, await appWithCloset());

    expect(screen.queryByLabelText('Suggested outfit')).toBeNull();
    await press('Suggest outfit');

    expect(screen.getByLabelText('Suggested outfit')).toBeTruthy();
    expect(screen.getByText('Blue tee · Top · blue')).toBeTruthy();
    expect(screen.getByText('Black jeans · Bottom · black')).toBeTruthy();
    expect(screen.getByText('Brown boots · Shoes · brown')).toBeTruthy();
    expect(screen.getByText('Weather is unavailable, so weather rules were skipped.')).toBeTruthy();
  });

  it('shows the weather that was used instead of saying it was skipped', async () => {
    const app = await appWithCloset({ weather: { temperatureC: 18, rainProbability: 0 } });
    await renderWithApp(<OutfitSuggestion />, app);

    await press('Suggest outfit');

    expect(screen.getByText('Weather: 18 °C · 0% rain')).toBeTruthy();
    expect(screen.queryByText(/weather rules were skipped/)).toBeNull();
  });

  it('Save favorite: tapping Save to favorites confirms and adds it to favorites', async () => {
    const app = await appWithCloset();
    await renderWithApp(<OutfitSuggestion />, app);
    await press('Suggest outfit');

    await press('Save to favorites');

    expect(screen.getByText('Saved to favorites.')).toBeTruthy();
    expect(app.feedback.getState().favorites).toHaveLength(1);
  });

  it('Log as worn: tapping Log as worn today confirms and records the rating', async () => {
    const app = await appWithCloset();
    await renderWithApp(<OutfitSuggestion />, app);
    await press('Suggest outfit');

    await press('Log as worn today');

    expect(screen.getByText('Logged as worn today.')).toBeTruthy();
    expect(app.feedback.getState().ratings[0]).toMatchObject({
      value: 'worn',
      ratedOn: '2026-06-15',
    });
  });

  it('Reject: tapping Reject shows a different outfit', async () => {
    const app = await appWithCloset();
    await renderWithApp(<OutfitSuggestion />, app);
    await press('Suggest outfit');
    expect(screen.getByText('Blue tee · Top · blue')).toBeTruthy();

    await press('Reject');

    expect(screen.queryByText('Blue tee · Top · blue')).toBeNull();
    expect(screen.getByText('Grey tee · Top · gray')).toBeTruthy();
    expect(app.feedback.getState().ratings[0].value).toBe('disliked');
  });

  it('marks an outfit that includes something worn recently', async () => {
    const app = await appWithCloset({}, false);
    await renderWithApp(<OutfitSuggestion />, app);
    await press('Suggest outfit');

    await press('Log as worn today');

    expect(screen.getByText('Includes something you wore recently.')).toBeTruthy();
  });

  it('No valid outfit: names the missing category instead of showing nothing', async () => {
    const app = await createTestApp();
    await app.repositories.items.create({ name: 'Blue tee', category: 'top', color: 'blue' });
    await app.repositories.items.create({
      name: 'Black jeans',
      category: 'bottom',
      color: 'black',
    });
    await app.closet.getState().load();
    await renderWithApp(<OutfitSuggestion />, app);

    await press('Suggest outfit');

    expect(screen.getByText('No shoes are available.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
  });

  it('chooses an occasion and clears it by choosing it again', async () => {
    const app = await appWithCloset();
    await renderWithApp(<OutfitSuggestion />, app);

    await press('Work');
    expect(app.feedback.getState().occasion).toBe('work');
    expect(screen.getByRole('button', { name: 'Work' })).toBeSelected();

    await press('Work');
    expect(app.feedback.getState().occasion).toBeNull();
  });

  it('shows a hint before the first request', async () => {
    await renderWithApp(<OutfitSuggestion />, await appWithCloset());
    expect(screen.getByText(/Choose an occasion if you like/)).toBeTruthy();
  });
});

describe('Favorites list', () => {
  it('says so when there are no favorites', async () => {
    await renderWithApp(<FavoritesList />, await appWithCloset());
    expect(screen.getByText('No favorite outfits yet.')).toBeTruthy();
  });

  it('Save favorite: lists saved outfits and lets one be removed', async () => {
    const app = await appWithCloset();
    app.feedback.getState().setOccasion('casual');
    await app.feedback.getState().suggest();
    await app.feedback.getState().saveFavorite();
    await renderWithApp(<FavoritesList />, app);

    expect(screen.getByText('Blue tee, Black jeans, Brown boots')).toBeTruthy();
    expect(screen.getByText('Occasion: casual')).toBeTruthy();

    await press('Remove Blue tee, Black jeans, Brown boots from favorites');

    expect(screen.getByText('No favorite outfits yet.')).toBeTruthy();
  });
});

describe('Rating history view (screen)', () => {
  it('says so when there are no ratings', async () => {
    await renderWithApp(<RatingHistoryList />, await appWithCloset());
    expect(screen.getByText('No ratings yet.')).toBeTruthy();
  });

  it('Rating history view: shows past ratings and worn outfits with their context', async () => {
    const app = await appWithCloset({ weather: { temperatureC: 12, rainProbability: 20 } });
    app.feedback.getState().setOccasion('work');
    await app.feedback.getState().suggest();
    await app.feedback.getState().logWorn();
    await renderWithApp(<RatingHistoryList />, app);

    await waitFor(() =>
      expect(screen.getByText('Blue tee, Black jeans, Brown boots')).toBeTruthy(),
    );
    expect(screen.getByText('Worn on 2026-06-15')).toBeTruthy();
    expect(screen.getByText('12 °C · 20% rain · work')).toBeTruthy();
  });

  it('shows ratings with no weather or occasion plainly', async () => {
    const app = await appWithCloset();
    await app.feedback.getState().suggest();
    await app.feedback.getState().reject();
    await renderWithApp(<RatingHistoryList />, app);

    await waitFor(() => expect(screen.getByText('No weather or occasion')).toBeTruthy());
    expect(screen.getByText('Disliked on 2026-06-15')).toBeTruthy();
  });

  it('Delete rating: removes it from the list and from the preference profile', async () => {
    const app = await appWithCloset();
    await app.feedback.getState().suggest();
    await app.feedback.getState().reject();
    expect(Object.keys(app.feedback.getState().getProfile()).length).toBeGreaterThan(0);
    await renderWithApp(<RatingHistoryList />, app);

    await waitFor(() => expect(screen.getByText('Disliked on 2026-06-15')).toBeTruthy());
    await press(/^Delete disliked rating from 2026-06-15/);

    expect(screen.getByText('No ratings yet.')).toBeTruthy();
    expect(app.feedback.getState().getProfile()).toEqual({});
  });
});

describe('Home navigation', () => {
  it('opens the outfit screen, favorites and history', async () => {
    const handlers = {
      onSuggest: jest.fn(),
      onFavorites: jest.fn(),
      onHistory: jest.fn(),
      onSettings: jest.fn(),
    };
    await renderWithApp(<HomeNavigation {...handlers} />, await createTestApp());

    await press('Suggest outfit');
    await press('Favorites');
    await press('History');

    expect(handlers.onSuggest).toHaveBeenCalledTimes(1);
    expect(handlers.onFavorites).toHaveBeenCalledTimes(1);
    expect(handlers.onHistory).toHaveBeenCalledTimes(1);
  });
});
