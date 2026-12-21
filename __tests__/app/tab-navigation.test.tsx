import { fireEvent, screen, within } from '@testing-library/react-native';
import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { renderRouter, testRouter } from 'expo-router/testing-library';

import TabsLayout from '@/app/(tabs)/_layout';
import { Text } from '@/components/themed';

const mockColorScheme = jest.fn<'light' | 'dark' | null, []>(() => 'light');
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: () => mockColorScheme(),
}));

const screenText = (name: string) => {
  const Screen = () => <Text>{`${name} screen`}</Text>;
  Screen.displayName = `${name}Screen`;
  return Screen;
};

/** The real tab layout with stand-in screens, so the navigation itself is what is tested. */
async function renderTabs(initialUrl = '/') {
  return renderRouter(
    {
      // The same shape as the real root layout: tabs first, other screens stacked above them.
      _layout: () => (
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      ),
      '(tabs)/_layout': TabsLayout,
      '(tabs)/index': screenText('Closet'),
      '(tabs)/outfit': screenText('Outfit'),
      '(tabs)/favorites': screenText('Favorites'),
      '(tabs)/history': screenText('History'),
      settings: screenText('Settings'),
      'item/new': screenText('Add item'),
    },
    { initialUrl },
  );
}

const tab = (name: string) => screen.getByRole('button', { name });

describe('Bottom tab navigation', () => {
  it('Switch tab: tapping a tab shows its screen', async () => {
    await renderTabs();
    expect(screen.getByText('Closet screen')).toBeTruthy();

    await fireEvent.press(tab('Favorites'));
    expect(screen.getByText('Favorites screen')).toBeTruthy();
    await fireEvent.press(tab('History'));
    expect(screen.getByText('History screen')).toBeTruthy();
    await fireEvent.press(tab('Suggest outfit'));
    expect(screen.getByText('Outfit screen')).toBeTruthy();
    await fireEvent.press(tab('Closet'));
    expect(screen.getByText('Closet screen')).toBeTruthy();
  });

  it('Tabs always reachable: all four tabs are present on every tab', async () => {
    await renderTabs();
    for (const current of ['Closet', 'Suggest outfit', 'Favorites', 'History']) {
      await fireEvent.press(tab(current));
      for (const name of ['Closet', 'Suggest outfit', 'Favorites', 'History']) {
        expect(tab(name)).toBeTruthy();
      }
    }
  });

  it('marks the current tab as selected and by more than color', async () => {
    await renderTabs();
    await fireEvent.press(tab('Favorites'));

    expect(tab('Favorites').props.accessibilityState).toMatchObject({ selected: true });
    expect(tab('Closet').props.accessibilityState).toMatchObject({ selected: false });
    const styleOf = (name: string) =>
      Object.assign(
        {},
        ...[within(tab(name)).getByText(name).props.style].flat(Infinity).filter(Boolean),
      );
    expect(styleOf('Favorites')).toMatchObject({
      fontWeight: '700',
      textDecorationLine: 'underline',
    });
    expect(styleOf('History').fontWeight).toBeUndefined();
    expect(styleOf('History').textDecorationLine).toBeUndefined();
  });

  it('Open settings: every tab has a Settings control that opens settings', async () => {
    await renderTabs();
    for (const name of ['Closet', 'Suggest outfit', 'Favorites', 'History']) {
      await fireEvent.press(tab(name));
      expect(screen.getByRole('button', { name: 'Settings' })).toBeTruthy();
    }
    await fireEvent.press(tab('Favorites'));
    await fireEvent.press(screen.getByRole('button', { name: 'Settings' }));

    expect(screen.getByText('Settings screen')).toBeTruthy();
    expect(screen).toHavePathname('/settings');
  });

  it('Add item and return: a screen above the tabs goes back to the tab it came from', async () => {
    await renderTabs();
    await fireEvent.press(tab('History'));

    await testRouter.push('/item/new');
    expect(screen.getByText('Add item screen')).toBeTruthy();

    await testRouter.back();
    expect(screen.getByText('History screen')).toBeTruthy();
  });

  it('keeps Settings out of the tab bar', async () => {
    await renderTabs();
    // Settings is a header control only: the control exists once, and there is no fifth tab.
    expect(screen.getAllByRole('button', { name: 'Settings' })).toHaveLength(1);
  });
});

describe('Navigation accessibility', () => {
  const flatStyle = (node: { props: { style?: unknown } }) =>
    Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean));

  afterEach(() => jest.restoreAllMocks());

  /** The style of the node or the nearest ancestor that sets `key`, as the tab library nests items. */
  type Node = ReturnType<typeof tab>;
  const styleWith = (node: Node, key: string) => {
    for (let at: Node | null = node; at; at = at.parent) {
      const style = flatStyle(at);
      if (key in style) return style;
    }
    return {} as Record<string, unknown>;
  };

  it.each([
    ['ios', 44],
    ['android', 48],
  ] as const)(
    'Large text tabs: on %s every tab and the Settings control keep the minimum target (%d)',
    async (os, minimum) => {
      jest.replaceProperty(Platform, 'OS', os);
      await renderTabs();

      for (const name of ['Closet', 'Suggest outfit', 'Favorites', 'History']) {
        expect(styleWith(tab(name), 'minHeight').minHeight).toBeGreaterThanOrEqual(minimum);
      }
      // The bar itself has a minimum but no fixed height, so a wrapped label makes it taller.
      const bar = styleWith(tab('Closet'), 'borderTopColor');
      expect(bar.minHeight).toBeGreaterThanOrEqual(minimum);
      expect('height' in bar && bar.height !== undefined).toBe(false);

      const settings = flatStyle(screen.getByRole('button', { name: 'Settings' }));
      expect(settings.minHeight).toBeGreaterThanOrEqual(minimum);
      expect(settings.minWidth).toBeGreaterThanOrEqual(minimum);
    },
  );

  it('Large text tabs: a label stays on one line and shrinks to its tab instead of clipping', async () => {
    await renderTabs();
    for (const name of ['Closet', 'Suggest outfit', 'Favorites', 'History']) {
      const label = within(tab(name)).getByText(name);
      expect(label.props.numberOfLines).toBe(1);
      expect(label.props.adjustsFontSizeToFit).toBe(true);
      expect(flatStyle(label).alignSelf).toBe('stretch');
    }
  });

  it('does not cap or switch off system text scaling in the tab labels', async () => {
    await renderTabs();
    for (const name of ['Closet', 'Suggest outfit', 'Favorites', 'History']) {
      const label = within(tab(name)).getByText(name);
      expect(label.props.allowFontScaling).not.toBe(false);
      expect(label.props.maxFontSizeMultiplier).toBeUndefined();
    }
  });

  it('Open settings: going back from Settings returns to the same tab', async () => {
    await renderTabs();
    await fireEvent.press(tab('History'));
    await fireEvent.press(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByText('Settings screen')).toBeTruthy();

    await testRouter.back();

    expect(screen.getByText('History screen')).toBeTruthy();
    expect(tab('History').props.accessibilityState).toMatchObject({ selected: true });
  });
});
