import { act, fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import SettingsScreen from '@/app/settings';
import { APPEARANCE_MODE_KEY } from '@/data/appearance-settings';
import type { AppearanceMode } from '@/domain/appearance';
import { DARK_PALETTE, LIGHT_PALETTE } from '@/domain/theme';

import { renderWithApp } from '../helpers/render-app';
import { createTestApp } from '../helpers/test-app';

/** A device whose light or dark setting the app can override, as React Native's Appearance does. */
const mockDevice = {
  scheme: 'light' as 'light' | 'dark',
  override: 'system' as AppearanceMode,
  listeners: new Set<() => void>(),
  current: () => (mockDevice.override === 'system' ? mockDevice.scheme : mockDevice.override),
  change(patch: { scheme?: 'light' | 'dark'; override?: AppearanceMode }) {
    Object.assign(mockDevice, patch);
    mockDevice.listeners.forEach((listener) => listener());
  },
  subscribe(listener: () => void) {
    mockDevice.listeners.add(listener);
    return () => mockDevice.listeners.delete(listener);
  },
};
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: function useColorScheme() {
    const { useSyncExternalStore } = jest.requireActual<typeof import('react')>('react');
    return useSyncExternalStore(mockDevice.subscribe, mockDevice.current);
  },
}));

const createApp = () =>
  createTestApp(undefined, { applyAppearance: (override) => mockDevice.change({ override }) });
const headingColor = () =>
  StyleSheet.flatten(screen.getByText('Appearance').props.style as never as object[]) as {
    color?: string;
  };
const choice = (name: string) => screen.getByRole('button', { name });

beforeEach(() => mockDevice.change({ scheme: 'light', override: 'system' }));

describe('Appearance choice', () => {
  it('System by default: the app follows the device while it is open', async () => {
    await renderWithApp(<SettingsScreen />, await createApp());
    expect(choice('System').props.accessibilityState).toMatchObject({ selected: true });
    expect(headingColor().color).toBe(LIGHT_PALETTE.text);

    await act(async () => mockDevice.change({ scheme: 'dark' }));

    expect(headingColor().color).toBe(DARK_PALETTE.text);
  });

  it('Choose dark: the screen turns dark at once on a light device, and it is saved', async () => {
    const app = await createApp();
    await renderWithApp(<SettingsScreen />, app);

    await fireEvent.press(choice('Dark'));

    expect(headingColor().color).toBe(DARK_PALETTE.text);
    expect(choice('Dark').props.accessibilityState).toMatchObject({ selected: true });
    expect(await app.repositories.settings.get(APPEARANCE_MODE_KEY)).toBe('dark');
  });

  it('Return to system: the app uses the device appearance and follows it again', async () => {
    await renderWithApp(<SettingsScreen />, await createApp());
    await fireEvent.press(choice('Dark'));

    await fireEvent.press(choice('System'));
    expect(headingColor().color).toBe(LIGHT_PALETTE.text);

    await act(async () => mockDevice.change({ scheme: 'dark' }));
    expect(headingColor().color).toBe(DARK_PALETTE.text);
  });

  it('Unrecognized stored choice: Settings shows System as chosen', async () => {
    const app = await createApp();
    await app.repositories.settings.set(APPEARANCE_MODE_KEY, 'sepia');
    await app.appearance.getState().load();
    await renderWithApp(<SettingsScreen />, app);
    expect(choice('System').props.accessibilityState).toMatchObject({ selected: true });
  });
});
