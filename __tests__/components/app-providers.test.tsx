import { act, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { AppProviders } from '@/components/app-providers';
import { useClosetStore } from '@/components/app-context';
import { openExpoDatabase } from '@/data/expo-database';

import { createTestDatabase } from '../helpers/test-database';

jest.mock('@/data/expo-database', () => ({ openExpoDatabase: jest.fn() }));
// The photo platform's native modules are never called while the app starts.
jest.mock('expo-crypto', () => ({ randomUUID: () => 'uuid' }));

function ItemCount() {
  const count = useClosetStore((state) => state.items.length);
  return <Text>{`items: ${count}`}</Text>;
}

describe('AppProviders', () => {
  it('opens the database, runs migrations and then shows the app', async () => {
    let openDatabase!: (db: ReturnType<typeof createTestDatabase>) => void;
    jest
      .mocked(openExpoDatabase)
      .mockReturnValue(new Promise((resolve) => (openDatabase = resolve)));

    await render(
      <AppProviders>
        <ItemCount />
      </AppProviders>,
    );

    expect(screen.getByLabelText('Loading your closet')).toBeTruthy();
    expect(screen.queryByText('items: 0')).toBeNull();

    await act(async () => openDatabase(createTestDatabase()));
    await waitFor(() => expect(screen.getByText('items: 0')).toBeTruthy());
  });

  it('tells the user when the database cannot be opened', async () => {
    jest.mocked(openExpoDatabase).mockRejectedValue(new Error('disk full'));

    await render(
      <AppProviders>
        <ItemCount />
      </AppProviders>,
    );

    await waitFor(() =>
      expect(screen.getByText('Could not open your closet: disk full')).toBeTruthy(),
    );
  });

  it('refuses to render screens without the services', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<ItemCount />)).rejects.toThrow('AppServicesProvider is missing');
    spy.mockRestore();
  });
});
