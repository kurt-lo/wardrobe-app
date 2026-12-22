import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import ClosetScreen from '@/app/(tabs)/closet';
import EditItemScreen from '@/app/item/[id]';
import NewItemScreen from '@/app/item/new';
import OutfitsScreen from '@/app/(tabs)/outfits';
import TodayScreen from '@/app/(tabs)/index';
import OutfitScreen from '@/app/outfit/[key]';
import SettingsScreen from '@/app/settings';
import { EMPTY_ITEM_FORM } from '@/domain/item-form';

import { renderWithApp } from '../helpers/render-app';
import { createTestApp } from '../helpers/test-app';
import { openOutfit } from '../helpers/today-flow';

const mockRouter = { push: jest.fn(), back: jest.fn() };
let mockParams: { id?: string; key?: string } = {};
jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));

beforeEach(() => {
  mockRouter.push.mockClear();
  mockRouter.back.mockClear();
  mockParams = {};
});

describe('closet screens', () => {
  it('the closet screen opens settings and an existing item', async () => {
    const app = await createTestApp();
    const saved = await app.closet
      .getState()
      .saveItem({ ...EMPTY_ITEM_FORM, name: 'Tee', category: 'top', color: 'white' });
    if (!saved.ok) throw new Error('setup failed');
    await renderWithApp(<ClosetScreen />, app);

    await fireEvent.press(screen.getByRole('button', { name: 'Settings' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/settings');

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

  it('the settings screen shows where weather comes from and lets the city be changed', async () => {
    await renderWithApp(<SettingsScreen />, await createTestApp());

    expect(screen.getByText('Weather uses your device location.')).toBeTruthy();
    expect(screen.getByLabelText('Search for a city')).toBeTruthy();
  });

  it('the screens above the tabs have a Back button', async () => {
    const app = await createTestApp();
    for (const build of [
      () => <NewItemScreen />,
      () => <EditItemScreen />,
      () => <SettingsScreen />,
    ]) {
      mockRouter.back.mockClear();
      const view = await renderWithApp(build(), app);
      await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
      expect(mockRouter.back).toHaveBeenCalledTimes(1);
      await view.unmount();
    }
  });

  it('Open an outfit: Today opens the outfit screen, which goes back after wearing it', async () => {
    const app = await createTestApp();
    for (const category of ['top', 'bottom', 'shoes'] as const) {
      await app.repositories.items.create({ name: category, category, color: 'black' });
    }
    await app.closet.getState().load();
    const today = await renderWithApp(<TodayScreen />, app);
    await openOutfit();
    const [{ params }] = mockRouter.push.mock.calls[0];
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/outfit/[key]', params });
    await today.unmount();

    mockParams = params;
    await renderWithApp(<OutfitScreen />, app);
    expect(screen.getByLabelText('Suggested outfit')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Wear today' }));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });

  it('the outfit screen says so when the outfit is no longer suggested', async () => {
    mockParams = { key: 'gone' };
    await renderWithApp(<OutfitScreen />, await createTestApp());
    expect(screen.getByText('This outfit is no longer in your suggestions.')).toBeTruthy();
  });

  it('Open history: the Outfits screen starts on favorites and switches to history', async () => {
    await renderWithApp(<OutfitsScreen />, await createTestApp());
    const option = (name: string) => screen.getByRole('button', { name });
    expect(screen.getByText('No favorite outfits yet.')).toBeTruthy();
    expect(option('Favorites').props.accessibilityState).toMatchObject({ selected: true });

    await fireEvent.press(option('History'));

    expect(screen.getByText('No ratings yet.')).toBeTruthy();
    expect(option('History').props.accessibilityState).toMatchObject({ selected: true });
    // Marked by weight as well as by the fill.
    expect(StyleSheet.flatten(screen.getByText('History').props.style)).toMatchObject({
      fontFamily: 'Figtree_700Bold',
    });
  });
});
