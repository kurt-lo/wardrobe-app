import { fireEvent, screen } from '@testing-library/react-native';

import ClosetScreen from '@/app/index';
import EditItemScreen from '@/app/item/[id]';
import NewItemScreen from '@/app/item/new';
import FavoritesScreen from '@/app/favorites';
import HistoryScreen from '@/app/history';
import OutfitScreen from '@/app/outfit';
import SettingsScreen from '@/app/settings';
import { EMPTY_ITEM_FORM } from '@/domain/item-form';

import { renderWithApp } from '../helpers/render-app';
import { createTestApp } from '../helpers/test-app';

const mockRouter = { push: jest.fn(), back: jest.fn() };
let mockParams: { id?: string } = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));

beforeEach(() => {
  mockRouter.push.mockClear();
  mockRouter.back.mockClear();
  mockParams = {};
});

describe('closet screens', () => {
  it('the closet screen opens the add form and an existing item', async () => {
    const app = await createTestApp();
    const saved = await app.closet
      .getState()
      .saveItem({ ...EMPTY_ITEM_FORM, name: 'Tee', category: 'top', color: 'white' });
    if (!saved.ok) throw new Error('setup failed');
    await renderWithApp(<ClosetScreen />, app);

    await fireEvent.press(screen.getByRole('button', { name: 'Add item' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/item/new');

    await fireEvent.press(screen.getByRole('button', { name: 'Tee, Top, white' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/item/[id]',
      params: { id: saved.item.id },
    });
  });

  it('the add screen goes back after saving', async () => {
    await renderWithApp(<NewItemScreen />, await createTestApp());

    await fireEvent.changeText(screen.getByLabelText('Name'), 'Tee');
    await fireEvent.press(screen.getByRole('button', { name: 'Top' }));
    await fireEvent.changeText(screen.getByLabelText('Color'), 'white');
    await fireEvent.press(screen.getByRole('button', { name: 'Save item' }));

    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });

  it('the edit screen loads the item named in the route', async () => {
    const app = await createTestApp();
    const saved = await app.closet
      .getState()
      .saveItem({ ...EMPTY_ITEM_FORM, name: 'Tee', category: 'top', color: 'white' });
    if (!saved.ok) throw new Error('setup failed');
    mockParams = { id: saved.item.id };
    await renderWithApp(<EditItemScreen />, app);

    expect(screen.getByLabelText('Name').props.value).toBe('Tee');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });

  it('the closet screen reaches the outfit, favorites, history and settings screens', async () => {
    await renderWithApp(<ClosetScreen />, await createTestApp());

    await fireEvent.press(screen.getByRole('button', { name: 'Suggest outfit' }));
    expect(mockRouter.push).toHaveBeenLastCalledWith('/outfit');
    await fireEvent.press(screen.getByRole('button', { name: 'Favorites' }));
    expect(mockRouter.push).toHaveBeenLastCalledWith('/favorites');
    await fireEvent.press(screen.getByRole('button', { name: 'History' }));
    expect(mockRouter.push).toHaveBeenLastCalledWith('/history');
    await fireEvent.press(screen.getByRole('button', { name: 'Settings' }));
    expect(mockRouter.push).toHaveBeenLastCalledWith('/settings');
  });

  it('the settings screen shows where weather comes from and lets the city be changed', async () => {
    await renderWithApp(<SettingsScreen />, await createTestApp());

    expect(screen.getByText('Weather uses your device location.')).toBeTruthy();
    expect(screen.getByLabelText('Search for a city')).toBeTruthy();
  });

  it('the outfit, favorites and history screens render their content', async () => {
    const app = await createTestApp();
    const outfit = await renderWithApp(<OutfitScreen />, app);
    expect(screen.getByRole('button', { name: 'Suggest outfit' })).toBeTruthy();
    await outfit.unmount();

    const favorites = await renderWithApp(<FavoritesScreen />, app);
    expect(screen.getByText('No favorite outfits yet.')).toBeTruthy();
    await favorites.unmount();

    await renderWithApp(<HistoryScreen />, app);
    expect(screen.getByText('No ratings yet.')).toBeTruthy();
  });
});
