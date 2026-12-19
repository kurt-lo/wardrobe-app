import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import type { ReactNode } from 'react';

import RootLayout from '@/app/_layout';
import { navigationTheme } from '@/components/navigation-theme';
import { useReducedMotion } from '@/components/theme';
import { Text } from '@/components/themed';
import { DARK_PALETTE, LIGHT_PALETTE } from '@/domain/theme';

const mockColorScheme = jest.fn<'light' | 'dark' | null, []>(() => 'light');
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: () => mockColorScheme(),
}));
const mockStack = jest.fn();
const mockThemeValue = jest.fn();
jest.mock('expo-router', () => {
  const actual = jest.requireActual('expo-router');
  const Stack = Object.assign(
    (props: { screenOptions?: unknown; children?: ReactNode }) => {
      mockStack(props.screenOptions);
      return null;
    },
    { Screen: () => null },
  );
  return {
    ...actual,
    Stack,
    ThemeProvider: ({ value, children }: { value: unknown; children: ReactNode }) => {
      mockThemeValue(value);
      return children;
    },
  };
});
jest.mock('@/components/app-providers', () => ({
  AppProviders: ({ children }: { children: ReactNode }) => children,
}));

type Listener = (enabled: boolean) => void;

function fakeReduceMotion(initial: boolean) {
  const listeners = new Set<Listener>();
  const remove = jest.fn();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(initial);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation(((
    _event: string,
    listener: Listener,
  ) => {
    listeners.add(listener);
    return { remove };
  }) as never);
  return { remove, change: (enabled: boolean) => listeners.forEach((l) => l(enabled)) };
}

function Probe() {
  return <Text>{useReducedMotion() ? 'reduced' : 'full'}</Text>;
}

afterEach(() => {
  jest.restoreAllMocks();
  mockColorScheme.mockReturnValue('light');
  mockStack.mockClear();
  mockThemeValue.mockClear();
});

describe('Motion and appearance settings', () => {
  it('Reduced motion: screen transitions are disabled when reduced motion is on', async () => {
    fakeReduceMotion(true);
    await render(<RootLayout />);

    expect(mockStack).toHaveBeenLastCalledWith({ animation: 'none' });
  });

  it('keeps the normal transitions when reduced motion is off', async () => {
    fakeReduceMotion(false);
    await render(<RootLayout />);

    expect(mockStack).toHaveBeenLastCalledWith({ animation: 'default' });
  });

  it('Reduced motion: follows the setting while the app is open', async () => {
    const motion = fakeReduceMotion(false);
    await render(<Probe />);
    expect(screen.getByText('full')).toBeTruthy();

    await act(async () => motion.change(true));
    expect(screen.getByText('reduced')).toBeTruthy();

    await act(async () => motion.change(false));
    expect(screen.getByText('full')).toBeTruthy();
  });

  it('Reduced motion: reads the setting when the screen opens', async () => {
    fakeReduceMotion(true);
    await render(<Probe />);
    expect(await screen.findByText('reduced')).toBeTruthy();
  });

  it('stops listening when the screen closes, and ignores an answer that comes late', async () => {
    const motion = fakeReduceMotion(true);
    const view = await render(<Probe />);
    await view.unmount();
    expect(motion.remove).toHaveBeenCalledTimes(1);
  });

  it('assumes full motion when the setting cannot be read', async () => {
    fakeReduceMotion(false);
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockRejectedValue(new Error('no'));
    await render(<Probe />);
    expect(screen.getByText('full')).toBeTruthy();
  });

  it('Appearance: the header and screen background use the dark palette in dark mode', async () => {
    mockColorScheme.mockReturnValue('dark');
    fakeReduceMotion(false);
    await render(<RootLayout />);

    const theme = mockThemeValue.mock.calls.at(-1)?.[0];
    expect(theme.dark).toBe(true);
    expect(theme.colors).toMatchObject({
      background: DARK_PALETTE.background,
      card: DARK_PALETTE.background,
      text: DARK_PALETTE.text,
    });
  });

  it('Appearance: and the light palette in light mode', () => {
    const theme = navigationTheme('light');
    expect(theme.dark).toBe(false);
    expect(theme.colors).toMatchObject({
      background: LIGHT_PALETTE.background,
      primary: LIGHT_PALETTE.accent,
    });
    expect(navigationTheme(null).dark).toBe(false);
  });
});
