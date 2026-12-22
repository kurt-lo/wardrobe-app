import { fireEvent, screen } from '@testing-library/react-native';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Platform, StyleSheet, View } from 'react-native';
import type { ReactElement } from 'react';

import ClosetScreen from '@/app/(tabs)/closet';
import EditItemScreen from '@/app/item/[id]';
import NewItemScreen from '@/app/item/new';
import OutfitsScreen from '@/app/(tabs)/outfits';
import TodayScreen from '@/app/(tabs)/index';
import OutfitScreen from '@/app/outfit/[key]';
import SettingsScreen from '@/app/settings';
import { ActionButton } from '@/components/action-button';
import { ChipGroup } from '@/components/choice-chips';
import { ClosetFilterBar } from '@/components/closet-filter-bar';
import { ClosetItemCard, itemAccessibilityLabel } from '@/components/closet-item-card';
import { IconButton } from '@/components/icon-button';
import { ScreenHeader } from '@/components/screen-header';
import { TextField } from '@/components/text-field';
import { Text } from '@/components/themed';
import { DEFAULT_FILTERS } from '@/domain/closet-filter';
import { currentOutfit } from '@/state/feedback-store';
import { DARK_PALETTE, LIGHT_PALETTE, minTouchTarget } from '@/domain/theme';

import { renderWithApp } from '../helpers/render-app';
import { createTestApp, type TestApp } from '../helpers/test-app';
import { makeItem } from '../helpers/fake-ai';

type Host = NonNullable<typeof screen.root>;

const mockRouter = { push: jest.fn(), back: jest.fn() };
let mockParams: { id?: string; key?: string } = {};
jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));

// The system appearance is set per test with mockColorScheme.
const mockColorScheme = jest.fn<'light' | 'dark' | null, []>(() => 'light');
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: () => mockColorScheme(),
}));

afterEach(() => {
  jest.restoreAllMocks();
  mockColorScheme.mockReturnValue('light');
  mockParams = {};
});

/** Every host element under the rendered screen. */
function hostElements(node: Host = screen.container, out: Host[] = []): Host[] {
  out.push(node);
  for (const child of node.children) if (typeof child !== 'string') hostElements(child, out);
  return out;
}
const ofType = (type: string) => hostElements().filter((node) => node.type === type);
/** Anything the user can press: a pressable shows up as an accessible element with a role. */
const pressables = () =>
  hostElements().filter((node) => node.props.accessible === true && node.props.accessibilityRole);
const style = (element: { props: { style?: unknown } }) =>
  StyleSheet.flatten(element.props.style as never) as Record<string, unknown>;
const useAndroid = () => jest.replaceProperty(Platform, 'OS', 'android');

async function appWithData(): Promise<TestApp & { itemId: string; outfitKey: string }> {
  const app = await createTestApp(undefined, {
    weather: { temperatureC: 14, rainProbability: 20 },
  });
  const names = [
    ['Blue tee', 'top', 'blue'],
    ['Black jeans', 'bottom', 'black'],
    ['Brown boots', 'shoes', 'brown'],
  ] as const;
  const created = [];
  for (const [name, category, color] of names) {
    created.push(
      await app.repositories.items.create({
        name,
        category,
        color,
        photoPath: 'file:///photos/a.jpg',
        thumbnailPath: 'file:///photos/a-t.jpg',
      }),
    );
  }
  await app.closet.getState().load();
  const outfit = await app.repositories.outfits.create({
    occasion: null,
    itemIds: created.map((item) => item.id),
  });
  await app.repositories.outfits.setFavorite(outfit.id, true);
  await app.repositories.ratings.create({
    value: 'worn',
    outfitId: outfit.id,
    itemIds: created.map((item) => item.id),
    context: { temperatureC: 14, rainProbability: 20, occasion: null },
    ratedOn: '2026-06-15',
  });
  await app.feedback.getState().load();
  await app.feedback.getState().prepare();
  return Object.assign(app, {
    itemId: created[0].id,
    outfitKey: currentOutfit(app.feedback.getState())?.key ?? '',
  });
}

type Screen = [string, () => ReactElement, (() => Promise<unknown>) | null];
const SCREENS: Screen[] = [
  ['closet', () => <ClosetScreen />, null],
  ['add item', () => <NewItemScreen />, null],
  ['edit item', () => <EditItemScreen />, null],
  ['today', () => <TodayScreen />, () => screen.findByRole('button', { name: /^Outfit: / })],
  ['outfit', () => <OutfitScreen />, null],
  ['favorites', () => <OutfitsScreen />, null],
  [
    'history',
    () => <OutfitsScreen />,
    () => fireEvent.press(screen.getByRole('button', { name: 'History' })),
  ],
  ['settings', () => <SettingsScreen />, null],
];

describe('Screen reader support', () => {
  it.each(SCREENS)('%s: every control has a role and a label', async (_name, build, act) => {
    const app = await appWithData();
    mockParams = { id: app.itemId, key: app.outfitKey };
    await renderWithApp(build(), app);
    await act?.();

    const found = pressables();
    expect(found.length).toBeGreaterThan(0);
    for (const pressable of found) {
      expect(pressable.props.accessibilityRole).toBeTruthy();
      expect(String(pressable.props.accessibilityLabel ?? '').trim()).not.toBe('');
    }
    for (const input of ofType('TextInput')) {
      expect(String(input.props.accessibilityLabel ?? '').trim()).not.toBe('');
    }
  });

  it.each(SCREENS)(
    '%s: every photo is labelled or hidden from the reader',
    async (_n, build, act) => {
      const app = await appWithData();
      mockParams = { id: app.itemId, key: app.outfitKey };
      await renderWithApp(build(), app);
      await act?.();

      for (const image of ofType('Image')) {
        const labelled = String(image.props.accessibilityLabel ?? '').trim() !== '';
        expect(labelled || image.props.accessible === false).toBe(true);
      }
    },
  );

  it('Item card: announces the name, category and color', async () => {
    const item = makeItem('a', { name: 'Blue tee', category: 'top', color: 'blue' });
    await renderWithApp(<ClosetItemCard item={item} onPress={jest.fn()} />, await createTestApp());

    expect(itemAccessibilityLabel(item)).toBe('Blue tee, Top, blue');
    expect(screen.getByRole('button', { name: 'Blue tee, Top, blue' })).toBeTruthy();
  });

  it('Item card: also announces a status other than active', () => {
    expect(itemAccessibilityLabel(makeItem('a', { status: 'damaged' }))).toContain('Damaged');
  });
});

describe('Touch targets and contrast', () => {
  const targets = (): [string, () => ReactElement][] => [
    ['button', () => <ActionButton label="Go" onPress={jest.fn()} />],
    ['icon button', () => <IconButton icon="heart" label="Save" onPress={jest.fn()} />],
    ['secondary button', () => <ActionButton label="Go" variant="secondary" onPress={jest.fn()} />],
    [
      'chip',
      () => <ChipGroup label="Season" options={['summer']} selected={[]} onToggle={jest.fn()} />,
    ],
  ];

  it.each(targets())('Buttons: a %s is at least 44 pt on iOS', async (_name, build) => {
    await renderWithApp(build(), await createTestApp());
    const pressable = pressables()[0];
    expect(style(pressable).minHeight).toBeGreaterThanOrEqual(44);
    expect(style(pressable).minWidth).toBeGreaterThanOrEqual(44);
  });

  it.each(targets())('Buttons: a %s is at least 48 dp on Android', async (_name, build) => {
    useAndroid();
    await renderWithApp(build(), await createTestApp());
    const pressable = pressables()[0];
    expect(style(pressable).minHeight).toBeGreaterThanOrEqual(48);
    expect(style(pressable).minWidth).toBeGreaterThanOrEqual(48);
  });

  it('Buttons: text fields and item cards meet the minimum on both platforms', async () => {
    for (const os of ['ios', 'android'] as const) {
      jest.replaceProperty(Platform, 'OS', os);
      await renderWithApp(
        <View>
          <TextField label="Name" value="" onChangeText={jest.fn()} />
          <ClosetItemCard item={makeItem('a')} onPress={jest.fn()} />
        </View>,
        await createTestApp(),
      );
      expect(style(ofType('TextInput')[0]).minHeight).toBeGreaterThanOrEqual(minTouchTarget(os));
      expect(style(pressables()[0]).minHeight).toBeGreaterThanOrEqual(minTouchTarget(os));
    }
  });

  it.each([
    ['ios', 44],
    ['android', 48],
  ] as const)(
    'Large text filters: on %s the Filters, chip and Clear controls all meet %d',
    async (os, minimum) => {
      jest.replaceProperty(Platform, 'OS', os);
      await renderWithApp(
        <ClosetFilterBar
          filters={{ ...DEFAULT_FILTERS, color: null }}
          colors={['navy']}
          onChange={jest.fn()}
          onClear={jest.fn()}
        />,
        await createTestApp(),
      );
      await fireEvent.press(screen.getByRole('button', { name: 'Filters' }));

      const found = pressables();
      expect(found.length).toBeGreaterThan(10); // Filters, every chip and Clear filters
      for (const pressable of found) {
        expect(style(pressable).minHeight).toBeGreaterThanOrEqual(minimum);
        expect(style(pressable).height).toBeUndefined();
      }
      expect(style(ofType('TextInput')[0]).minHeight).toBeGreaterThanOrEqual(minimum);
    },
  );

  it.each([undefined, jest.fn()])(
    'Buttons: the header control meets the minimum',
    async (onBack) => {
      await renderWithApp(<ScreenHeader title="Closet" onBack={onBack} />, await createTestApp());
      const [control] = pressables().filter((node) => node.props.accessibilityRole === 'button');
      expect(control.props.accessibilityLabel).toBe(onBack ? 'Back' : 'Settings');
      expect(style(control).minHeight).toBeGreaterThanOrEqual(44);
      expect(style(control).minWidth).toBeGreaterThanOrEqual(44);
    },
  );

  it('Buttons: a short label can carry a full accessible name', async () => {
    await renderWithApp(
      <ActionButton label="Remove" accessibilityLabel="Remove Tee" onPress={jest.fn()} />,
      await createTestApp(),
    );
    expect(screen.getByRole('button', { name: 'Remove Tee' })).toHaveTextContent('Remove');
  });

  it('Buttons: a disabled button is still full size', async () => {
    await renderWithApp(
      <ActionButton label="Go" disabled onPress={jest.fn()} />,
      await createTestApp(),
    );
    expect(style(pressables()[0]).minHeight).toBeGreaterThanOrEqual(44);
  });
});

describe('Text scaling and color independence', () => {
  const COMPONENT_FILES = ['components', 'app'].flatMap((dir) =>
    (readdirSync(dir, { recursive: true }) as string[])
      .filter((file) => file.endsWith('.tsx'))
      .map((file) => join(dir, file)),
  );

  it('Large text: nothing switches off or caps system text scaling', () => {
    for (const file of COMPONENT_FILES) {
      const source = readFileSync(file, 'utf8');
      expect(source).not.toMatch(/allowFontScaling\s*=\s*\{?\s*false/);
      expect(source).not.toMatch(/maxFontSizeMultiplier/);
    }
  });

  it('Large text: controls and text have no fixed height, so they grow instead of clipping', () => {
    for (const file of COMPONENT_FILES) {
      const source = readFileSync(file, 'utf8');
      // Only photos and their placeholders have a fixed size, and they hold no text but "No photo".
      const fixed = [...source.matchAll(/^\s*(\w+): \{[^}]*\bheight: \d+/gm)].map((m) => m[1]);
      expect(fixed.filter((name) => !/thumbnail|preview|placeholder/.test(name))).toEqual([]);
    }
  });

  it('Large text: a button wraps long text and keeps padding around it', async () => {
    await renderWithApp(
      <ActionButton label="A fairly long button label" onPress={jest.fn()} />,
      await createTestApp(),
    );
    expect(style(pressables()[0]).paddingVertical).toBeGreaterThan(0);
    expect(style(screen.getByText('A fairly long button label')).textAlign).toBe('center');
  });

  it('Color independence: the color is also shown by name on the item card', async () => {
    await renderWithApp(
      <ClosetItemCard item={makeItem('a', { color: 'olive' })} onPress={jest.fn()} />,
      await createTestApp(),
    );
    expect(screen.getByText(/olive/)).toBeTruthy();
  });

  it('Color independence: a selected chip has a check mark as well as a color', async () => {
    await renderWithApp(
      <ChipGroup
        label="Season"
        options={['summer', 'winter']}
        selected={['summer']}
        onToggle={jest.fn()}
      />,
      await createTestApp(),
    );
    expect(screen.getByText('✓ Summer')).toBeTruthy();
    expect(screen.getByText('Winter')).toBeTruthy();
  });

  it('Color independence: a status other than active is spelled out', async () => {
    await renderWithApp(
      <ClosetItemCard item={makeItem('a', { status: 'damaged' })} onPress={jest.fn()} />,
      await createTestApp(),
    );
    expect(screen.getByText('Damaged')).toBeTruthy();
  });

  it('Color independence: an error is words with an alert role, not only a red outline', async () => {
    await renderWithApp(
      <TextField label="Name" value="" onChangeText={jest.fn()} error="Enter a name." />,
      await createTestApp(),
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a name.');
  });
});

describe('Motion and appearance settings (appearance)', () => {
  it('Appearance: text, buttons and fields use the dark palette when the system is dark', async () => {
    mockColorScheme.mockReturnValue('dark');
    await renderWithApp(
      <View>
        <Text>Hello</Text>
        <ActionButton label="Go" onPress={jest.fn()} />
        <TextField label="Name" value="" onChangeText={jest.fn()} />
      </View>,
      await createTestApp(),
    );

    expect(style(screen.getByText('Hello')).color).toBe(DARK_PALETTE.text);
    expect(style(pressables()[0]).backgroundColor).toBe(DARK_PALETTE.accent);
    expect(style(screen.getByText('Go')).color).toBe(DARK_PALETTE.onAccent);
    expect(style(ofType('TextInput')[0]).color).toBe(DARK_PALETTE.text);
  });

  it('Appearance: the light palette is used when the system is light', async () => {
    mockColorScheme.mockReturnValue('light');
    await renderWithApp(
      <View>
        <Text>Hello</Text>
        <ActionButton label="Go" onPress={jest.fn()} />
      </View>,
      await createTestApp(),
    );
    expect(style(screen.getByText('Hello')).color).toBe(LIGHT_PALETTE.text);
    expect(style(pressables()[0]).backgroundColor).toBe(LIGHT_PALETTE.accent);
  });

  it('Appearance: no screen file hard-codes a color', () => {
    for (const dir of ['components', 'app']) {
      for (const file of readdirSync(dir, { recursive: true }) as string[]) {
        if (!file.endsWith('.tsx')) continue;
        const source = readFileSync(join(dir, file), 'utf8');
        expect(`${file}: ${source.match(/#[0-9a-fA-F]{3,8}\b/g)?.join(',') ?? ''}`).toBe(
          `${file}: `,
        );
      }
    }
  });
});
