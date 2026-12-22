import { screen } from '@testing-library/react-native';

import { FavoritesList } from '@/components/favorites-list';
import { RatingHistoryList } from '@/components/rating-history-list';

import { renderWithApp } from '../helpers/render-app';
import { createTestApp } from '../helpers/test-app';

const NAMES = 'Blue tee, Jeans, Boots';

/** One outfit that was saved as a favorite and then worn. */
async function appWithSavedOutfit(photos = true) {
  const app = await createTestApp();
  for (const [name, category] of [
    ['Blue tee', 'top'],
    ['Jeans', 'bottom'],
    ['Boots', 'shoes'],
  ] as const) {
    await app.repositories.items.create({
      name,
      category,
      color: 'black',
      photoPath: photos ? `file:///${name}.jpg` : null,
      thumbnailPath: photos ? `file:///${name}-small.jpg` : null,
    });
  }
  await app.closet.getState().load();
  await app.feedback.getState().prepare();
  await app.feedback.getState().saveFavorite();
  await app.feedback.getState().logWorn();
  return app;
}

const photoUris = () =>
  screen
    .queryAllByTestId(/^outfit-photo-/)
    .map((image) => image.props.source.uri)
    .sort();
const ALL_PHOTOS = ['Blue tee', 'Boots', 'Jeans'].map((name) => `file:///${name}-small.jpg`);

describe('Pictures in Favorites and History', () => {
  it('Picture in Favorites: shows the photos with the names', async () => {
    await renderWithApp(<FavoritesList />, await appWithSavedOutfit());
    expect(screen.getByLabelText(`Outfit picture: ${NAMES}`)).toBeTruthy();
    expect(photoUris()).toEqual(ALL_PHOTOS);
    expect(screen.getByText(NAMES)).toBeTruthy();
  });

  it('Picture in History: shows the photos with the date and names', async () => {
    await renderWithApp(<RatingHistoryList />, await appWithSavedOutfit());
    // Saving a favorite also records a liked rating, so the outfit is listed twice.
    expect(await screen.findAllByLabelText(`Outfit picture: ${NAMES}`)).toHaveLength(2);
    expect(photoUris()).toEqual([...ALL_PHOTOS, ...ALL_PHOTOS].sort());
    expect(screen.getByText('Worn on 2026-06-15')).toBeTruthy();
    expect(screen.getAllByText(NAMES)).toHaveLength(2);
  });

  it('Deleted item in a saved outfit: its name takes the place of its photo', async () => {
    const app = await appWithSavedOutfit();
    const boots = app.closet.getState().items.find(({ name }) => name === 'Boots');
    await app.closet.getState().deleteItem(boots?.id ?? '');
    await app.feedback.getState().load();

    await renderWithApp(<FavoritesList />, app);

    expect(photoUris()).toEqual(ALL_PHOTOS.filter((uri) => !uri.includes('Boots')));
    expect(screen.getByText('Boots')).toBeTruthy();
  });

  it('shows only the text when no item has a photo', async () => {
    await renderWithApp(<FavoritesList />, await appWithSavedOutfit(false));
    expect(screen.queryByLabelText(/^Outfit picture/)).toBeNull();
    expect(screen.getByText(NAMES)).toBeTruthy();
  });
});
