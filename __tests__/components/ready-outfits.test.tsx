import { act, fireEvent, screen } from '@testing-library/react-native';
import { AppState, StyleSheet, type AppStateStatus } from 'react-native';

import { ReadyOutfits } from '@/components/ready-outfits';

import { MILD } from '../helpers/fake-weather';
import { renderWithApp } from '../helpers/render-app';
import { createTestApp } from '../helpers/test-app';
import { cardNames, outfitCards } from '../helpers/today-flow';

const mockWindow = jest.fn(() => ({ width: 400, height: 800, scale: 2, fontScale: 1 }));
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow(),
}));

async function appWithCloset() {
  const app = await createTestApp(undefined, { weather: MILD });
  for (const [name, category] of [
    ['Blue tee', 'top'],
    ['Grey tee', 'top'],
    ['Jeans', 'bottom'],
    ['Boots', 'shoes'],
  ] as const) {
    const photo = `file:///${name}`;
    await app.repositories.items.create({
      name,
      category,
      color: 'black',
      photoPath: `${photo}.jpg`,
      thumbnailPath: `${photo}-small.jpg`,
    });
  }
  await app.closet.getState().load();
  return app;
}

const setFontScale = (fontScale: number) =>
  mockWindow.mockReturnValue({ width: 400, height: 800, scale: 2, fontScale });
const widths = () =>
  outfitCards().map((card) => (StyleSheet.flatten(card.props.style) as { width: string }).width);

afterEach(() => {
  jest.restoreAllMocks();
  setFontScale(1);
});

describe('Ready outfits (Today)', () => {
  it('Outfits ready on opening: they show without any tap', async () => {
    await renderWithApp(<ReadyOutfits active onOpen={jest.fn()} />, await appWithCloset());
    expect(await screen.findByText('2 outfits for you')).toBeTruthy();
    expect(cardNames()).toEqual(['Blue tee, Jeans, Boots', 'Grey tee, Jeans, Boots']);
    expect(screen.getByText('Blue tee, Jeans')).toBeTruthy();
  });

  it('does nothing while another tab is showing', async () => {
    const app = await appWithCloset();
    await renderWithApp(<ReadyOutfits active={false} onOpen={jest.fn()} />, app);
    expect(screen.getByText('Getting your outfits ready...')).toBeTruthy();
    expect(app.weatherClient.fetchCurrent).not.toHaveBeenCalled();
  });

  it('Open an outfit: tapping a card opens that outfit', async () => {
    const app = await appWithCloset();
    const onOpen = jest.fn();
    await renderWithApp(<ReadyOutfits active onOpen={onOpen} />, app);
    await screen.findByText('2 outfits for you');

    await fireEvent.press(outfitCards()[1]);

    const { result } = app.feedback.getState();
    expect(onOpen).toHaveBeenCalledWith(result?.kind === 'ok' ? result.outfits[1].key : null);
  });

  it('Filter by occasion: a chip filters at once and says when nothing fits', async () => {
    const app = await appWithCloset();
    await renderWithApp(<ReadyOutfits active onOpen={jest.fn()} />, app);
    await screen.findByText('2 outfits for you');

    await fireEvent.press(screen.getByRole('button', { name: 'Formal' }));
    expect(outfitCards()).toHaveLength(0);
    expect(screen.getByRole('alert')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Formal' }));
    expect(outfitCards()).toHaveLength(2);
  });

  it('Closet changed: a deleted item leaves the grid', async () => {
    const app = await appWithCloset();
    await renderWithApp(<ReadyOutfits active onOpen={jest.fn()} />, app);
    await screen.findByText('2 outfits for you');

    await act(async () => {
      await app.closet.getState().deleteItem(app.closet.getState().items[0].id);
    });

    expect(await screen.findByText('1 outfit for you')).toBeTruthy();
  });

  it('New day: prepares again when the app comes back to the front', async () => {
    let change: (state: AppStateStatus) => void = () => undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      _event: string,
      run: (state: AppStateStatus) => void,
    ) => {
      change = run;
      return { remove: jest.fn() };
    }) as never);
    const app = await appWithCloset();
    await renderWithApp(<ReadyOutfits active onOpen={jest.fn()} />, app);
    await screen.findByText('2 outfits for you');

    app.clock.now = new Date(2026, 5, 16, 8);
    await act(async () => change('active'));

    expect(app.weatherClient.fetchCurrent).toHaveBeenCalledTimes(2);
  });

  it('loads the small photos in the grid', async () => {
    await renderWithApp(<ReadyOutfits active onOpen={jest.fn()} />, await appWithCloset());
    await screen.findByText('2 outfits for you');
    const uris = screen.getAllByTestId(/^outfit-photo-/).map((image) => image.props.source.uri);
    expect(uris).toHaveLength(6);
    expect(uris.every((uri: string) => uri.endsWith('-small.jpg'))).toBe(true);
  });

  it('Large text grid: two columns normally, one column at 200%', async () => {
    setFontScale(1);
    const view = await renderWithApp(
      <ReadyOutfits active onOpen={jest.fn()} />,
      await appWithCloset(),
    );
    await screen.findByText('2 outfits for you');
    expect(widths()).toEqual(['48.5%', '48.5%']);
    await view.unmount();

    setFontScale(2);
    await renderWithApp(<ReadyOutfits active onOpen={jest.fn()} />, await appWithCloset());
    await screen.findByText('2 outfits for you');
    expect(widths()).toEqual(['100%', '100%']);
  });
});
