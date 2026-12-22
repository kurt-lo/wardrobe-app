import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { Stack } from 'expo-router';
import { renderRouter, testRouter } from 'expo-router/testing-library';
import { FlatList, Keyboard, Platform, StyleSheet } from 'react-native';

import TabsLayout from '@/app/(tabs)/_layout';
import { useBarClearance } from '@/components/bar-clearance';
import { OutfitsView } from '@/components/outfits-view';
import { ScreenHeader } from '@/components/screen-header';
import { Text } from '@/components/themed';

jest.mock('@/components/favorites-list', () => ({ FavoritesList: () => null }));
jest.mock('@/components/rating-history-list', () => ({ RatingHistoryList: () => null }));

const TABS = ['Today', 'Closet', 'Outfits'];

const screenText = (name: string) => {
  const Screen = () => (
    <>
      <ScreenHeader title={name} />
      <Text>{`${name} screen`}</Text>
    </>
  );
  Screen.displayName = `${name}Screen`;
  return Screen;
};

/** A list with the bottom padding every tab's content uses. */
function ClosetStandIn() {
  const clearance = useBarClearance();
  return (
    <>
      <ScreenHeader title="Closet" />
      <FlatList
        testID="list"
        contentContainerStyle={{ paddingBottom: clearance }}
        data={['Closet screen']}
        renderItem={({ item }) => <Text>{item}</Text>}
      />
    </>
  );
}

function OutfitsStandIn() {
  return (
    <>
      <ScreenHeader title="Outfits" />
      <Text>Outfits screen</Text>
      <OutfitsView />
    </>
  );
}

/** The real tab layout with stand-in screens, so the navigation itself is what is tested. */
async function renderTabs(initialUrl = '/closet') {
  return renderRouter(
    {
      // The same shape as the real root layout: tabs first, other screens stacked above them.
      _layout: () => (
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      ),
      '(tabs)/_layout': TabsLayout,
      '(tabs)/closet': ClosetStandIn,
      '(tabs)/index': screenText('Today'),
      '(tabs)/outfits': OutfitsStandIn,
      settings: () => <Text>Settings screen</Text>,
      'item/new': () => <Text>Add item screen</Text>,
    },
    { initialUrl },
  );
}

const tab = (name: string) => screen.getByRole('tab', { name });
const button = (name: string) => screen.getByRole('button', { name });
const isCurrent = (name: string) => tab(name).props.accessibilityState.selected;
const styleOf = (node: { props: { style?: unknown } }) =>
  StyleSheet.flatten(node.props.style as never) as Record<string, unknown>;

afterEach(() => jest.restoreAllMocks());

describe('Bottom tab navigation', () => {
  it('Outfits ready on opening: the app opens on Today', async () => {
    await renderTabs('/');
    expect(screen.getByText('Today screen')).toBeTruthy();
    expect(isCurrent('Today')).toBe(true);
  });

  it('Switch tab: tapping a tab shows its screen and name', async () => {
    await renderTabs();

    for (const name of ['Outfits', 'Today', 'Closet']) {
      await fireEvent.press(tab(name));
      expect(screen.getByText(`${name} screen`)).toBeTruthy();
      expect(isCurrent(name)).toBe(true);
      expect(within(tab(name)).getByText(name)).toBeTruthy();
    }
  });

  it('Tabs always reachable: all three tabs are present on every tab', async () => {
    await renderTabs();
    for (const current of TABS) {
      await fireEvent.press(tab(current));
      expect(screen.getAllByRole('tab')).toHaveLength(3);
      for (const name of TABS) expect(tab(name)).toBeTruthy();
    }
  });

  it('marks only the current tab, with its name in bold as well as color', async () => {
    await renderTabs();
    await fireEvent.press(tab('Outfits'));

    expect(TABS.map(isCurrent)).toEqual([false, false, true]);
    expect(styleOf(within(tab('Outfits')).getByText('Outfits')).fontFamily).toBe('Figtree_700Bold');
    expect(within(tab('Closet')).queryByText('Closet')).toBeNull();
  });
});

describe('Settings and Add item', () => {
  it('Open settings: every tab has the control, and back returns to the same tab', async () => {
    await renderTabs();
    for (const name of TABS) {
      await fireEvent.press(tab(name));
      await fireEvent.press(button('Settings'));
      expect(screen.getByText('Settings screen')).toBeTruthy();
      expect(screen).toHavePathname('/settings');

      await testRouter.back();
      expect(isCurrent(name)).toBe(true);
    }
  });

  it('Add item from any tab: opens the form, and back returns to the same tab', async () => {
    await renderTabs();
    for (const name of TABS) {
      await fireEvent.press(tab(name));
      await fireEvent.press(button('Add item'));
      expect(screen.getByText('Add item screen')).toBeTruthy();

      await testRouter.back();
      expect(screen.getByText(`${name} screen`)).toBeTruthy();
      expect(isCurrent(name)).toBe(true);
    }
  });

  it('Add item and return: Closet is shown again after going back', async () => {
    await renderTabs();
    await fireEvent.press(button('Add item'));
    await testRouter.back();
    expect(screen.getByText('Closet screen')).toBeTruthy();
  });
});

describe('Favorites and History share the Outfits tab', () => {
  it('Outfits choice kept between tabs: History is still shown after visiting Closet', async () => {
    await renderTabs();
    await fireEvent.press(tab('Outfits'));
    await fireEvent.press(button('History'));

    await fireEvent.press(tab('Closet'));
    await fireEvent.press(tab('Outfits'));

    expect(button('History').props.accessibilityState).toMatchObject({ selected: true });
  });
});

describe('Content clears the floating bar', () => {
  it('Last item reachable: content can scroll past the height the bar covers', async () => {
    await renderTabs();
    const bar = screen.getByTestId('floating-bar');
    await fireEvent(bar, 'layout', { nativeEvent: { layout: { height: 70 } } });

    const { paddingBottom } = StyleSheet.flatten(
      screen.getByTestId('list').props.contentContainerStyle,
    ) as { paddingBottom: number };
    expect(paddingBottom).toBeGreaterThan(70 + Number(styleOf(bar).bottom));
  });

  it('Keyboard open: the bar hides, and returns when the keyboard closes', async () => {
    const listeners: Record<string, () => void> = {};
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((event: string, run: () => void) => {
      listeners[event] = run;
      return { remove: jest.fn() };
    }) as never);
    await renderTabs();

    await act(async () => listeners.keyboardDidShow());
    expect(screen.queryByTestId('floating-bar')).toBeNull();

    await act(async () => listeners.keyboardDidHide());
    expect(screen.getByTestId('floating-bar')).toBeTruthy();
  });
});

describe('Navigation accessibility', () => {
  it.each([
    ['ios', 44],
    ['android', 48],
  ] as const)('Large text tabs: on %s every control keeps the minimum target', async (os, min) => {
    jest.replaceProperty(Platform, 'OS', os);
    await renderTabs();
    for (const control of [...TABS.map(tab), button('Add item'), button('Settings')]) {
      const style = styleOf(control);
      expect(style.minHeight).toBeGreaterThanOrEqual(min);
      expect(style.minWidth).toBeGreaterThanOrEqual(min);
      // No fixed height, so the control grows with the text.
      expect(style.height).toBeUndefined();
    }
  });

  it('Large text tabs: the current name stays on one line and shrinks to fit', async () => {
    await renderTabs();
    const label = within(tab('Closet')).getByText('Closet');
    expect(label.props.numberOfLines).toBe(1);
    expect(label.props.adjustsFontSizeToFit).toBe(true);
    expect(label.props.allowFontScaling).not.toBe(false);
    expect(label.props.maxFontSizeMultiplier).toBeUndefined();
  });
});
