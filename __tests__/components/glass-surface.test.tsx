import { act, render, screen } from '@testing-library/react-native';
import { createRef, type ComponentRef } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, type View } from 'react-native';

import { Backdrop } from '@/components/backdrop';
import { GlassSurface } from '@/components/glass-surface';
import { Text } from '@/components/themed';
import { LIGHT_PALETTE } from '@/domain/theme';

const surface = () => (
  <GlassSurface blurTarget={createRef<ComponentRef<typeof View>>()}>
    <Text>Tabs</Text>
  </GlassSurface>
);

function fakeReduceTransparency(initial: boolean) {
  let listener: (enabled: boolean) => void = () => undefined;
  jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(initial);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation(((
    event: string,
    run: (enabled: boolean) => void,
  ) => {
    if (event === 'reduceTransparencyChanged') listener = run;
    return { remove: jest.fn() };
  }) as never);
  return { change: (enabled: boolean) => listener(enabled) };
}

function useDevice(os: 'ios' | 'android', version: number) {
  jest.replaceProperty(Platform, 'OS', os);
  Object.defineProperty(Platform, 'Version', { configurable: true, get: () => version });
}

const originalVersion = Object.getOwnPropertyDescriptor(Platform, 'Version');
afterEach(() => {
  jest.restoreAllMocks();
  if (originalVersion) Object.defineProperty(Platform, 'Version', originalVersion);
});

const expectSolid = () => {
  expect(screen.queryByTestId('glass-blur')).toBeNull();
  expect(StyleSheet.flatten(screen.getByTestId('glass-solid').props.style)).toMatchObject({
    backgroundColor: LIGHT_PALETTE.barSolid,
  });
  expect(screen.getByText('Tabs')).toBeTruthy();
};

describe('Glass has a solid fallback', () => {
  it.each([
    ['ios', 18],
    ['android', 31],
  ] as const)('blurs on %s %d', async (os, version) => {
    useDevice(os, version);
    fakeReduceTransparency(false);
    await render(surface());
    expect(screen.getByTestId('glass-blur')).toBeTruthy();
    expect(screen.getByText('Tabs')).toBeTruthy();
  });

  it('Blur unavailable: Android before version 12 gets a solid background', async () => {
    useDevice('android', 30);
    fakeReduceTransparency(false);
    await render(surface());
    expectSolid();
  });

  it('Reduce transparency: is solid when the setting is already on', async () => {
    useDevice('ios', 18);
    fakeReduceTransparency(true);
    await render(surface());
    expectSolid();
  });

  it('Reduce transparency: turns solid when the setting is turned on while open', async () => {
    useDevice('ios', 18);
    const setting = fakeReduceTransparency(false);
    await render(surface());
    expect(screen.getByTestId('glass-blur')).toBeTruthy();

    await act(async () => setting.change(true));
    expectSolid();
  });
});

describe('Backdrop', () => {
  it('draws one glow per backdrop color and takes no touches', async () => {
    await render(<Backdrop />);
    const backdrop = screen.getByTestId('backdrop');
    const style = StyleSheet.flatten(backdrop.props.style) as {
      experimental_backgroundImage: string;
    };
    expect(style.experimental_backgroundImage.match(/radial-gradient/g)).toHaveLength(
      LIGHT_PALETTE.backdropStops.length,
    );
    expect(backdrop.props.pointerEvents).toBe('none');
  });
});
