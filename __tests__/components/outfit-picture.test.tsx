import { fireEvent, screen, within } from '@testing-library/react-native';

import type { Category } from '@/domain/closet-types';

import { renderWithApp } from '../helpers/render-app';
import { createTestApp } from '../helpers/test-app';
import { openOutfit, TodayFlow } from '../helpers/today-flow';

type Piece = [name: string, category: Category, photo: string | null];

const OUTFIT: Piece[] = [
  ['Blue tee', 'top', 'file:///tee.jpg'],
  ['Black jeans', 'bottom', 'file:///jeans.jpg'],
  ['Brown boots', 'shoes', 'file:///boots.jpg'],
];

async function suggest(pieces: Piece[]) {
  const app = await createTestApp();
  for (const [name, category, photoPath] of pieces) {
    await app.repositories.items.create({ name, category, color: 'black', photoPath });
  }
  await app.closet.getState().load();
  await renderWithApp(<TodayFlow />, app);
  await openOutfit();
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const picture = () => screen.getByLabelText(/^Outfit picture/);
const photos = () =>
  within(picture())
    .queryAllByTestId(/^outfit-photo-/)
    .map((image) => image.props.source.uri)
    .sort();

describe('Outfit shown as one picture (Today)', () => {
  it('Combined outfit picture: shows every photo together, with the names below', async () => {
    await suggest(OUTFIT);

    expect(photos()).toEqual(['file:///boots.jpg', 'file:///jeans.jpg', 'file:///tee.jpg']);
    expect(screen.getByText('Blue tee · Top · black')).toBeTruthy();
    expect(screen.getByText('Black jeans · Bottom · black')).toBeTruthy();
    expect(screen.getByText('Brown boots · Shoes · black')).toBeTruthy();
  });

  it('Actions under the picture: they come after it and before the names', async () => {
    await suggest(OUTFIT);
    const tree = JSON.stringify(screen.toJSON());
    const positions = ['Outfit picture', 'Wear today', 'Reject', 'boots.jpg', ' · Bottom'].map(
      (text) => tree.indexOf(text),
    );
    const [image, wear, reject, photo, names] = positions;
    expect(Math.min(...positions)).toBeGreaterThan(-1);
    expect(image).toBeLessThan(wear);
    expect(photo).toBeLessThan(wear);
    expect(wear).toBeLessThan(reject);
    expect(reject).toBeLessThan(names);
  });

  it('Picture follows the suggestion: rejecting shows the photos of the next outfit', async () => {
    await suggest([...OUTFIT, ['Grey tee', 'top', 'file:///grey.jpg']]);
    expect(photos()).toContain('file:///tee.jpg');

    await press('Reject');
    await openOutfit();

    expect(photos()).toContain('file:///grey.jpg');
    expect(photos()).not.toContain('file:///tee.jpg');
  });

  it('Item without a photo: its place shows its name, and the other photos still show', async () => {
    await suggest([['Blue tee', 'top', null], ...OUTFIT.slice(1)]);

    expect(within(picture()).getByText('Blue tee')).toBeTruthy();
    expect(photos()).toEqual(['file:///boots.jpg', 'file:///jeans.jpg']);
  });

  it('Photo cannot be read: its place shows its name', async () => {
    await suggest(OUTFIT);
    const [first] = within(picture()).getAllByTestId(/^outfit-photo-/);

    await fireEvent(first, 'error');

    expect(photos()).toHaveLength(2);
    expect(within(picture()).getByText('Blue tee')).toBeTruthy();
  });

  it('No photos at all: only the names are listed', async () => {
    await suggest(OUTFIT.map(([name, category]) => [name, category, null]));

    expect(screen.queryByLabelText(/^Outfit picture/)).toBeNull();
    expect(screen.getByText('Blue tee · Top · black')).toBeTruthy();
  });

  it('Picture described: one image names every item', async () => {
    await suggest(OUTFIT);

    expect(picture().props).toMatchObject({
      accessible: true,
      accessibilityRole: 'image',
      accessibilityLabel: 'Outfit picture: Blue tee, Black jeans, Brown boots',
    });
  });
});
