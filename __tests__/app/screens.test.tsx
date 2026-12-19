import { fireEvent, screen } from '@testing-library/react-native';

import ClosetScreen from '@/app/index';
import EditItemScreen from '@/app/item/[id]';
import NewItemScreen from '@/app/item/new';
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
});
