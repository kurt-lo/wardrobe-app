import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { CitySearch } from '@/components/city-search';
import { HomeNavigation } from '@/components/home-navigation';
import { OutfitSuggestion } from '@/components/outfit-suggestion';
import { WeatherSettings } from '@/components/weather-settings';

import { BERLIN, MILD, PARIS } from '../helpers/fake-weather';
import { renderWithApp } from '../helpers/render-app';
import { createTestApp, type TestAppOptions } from '../helpers/test-app';

async function appWithCloset(options: TestAppOptions = {}) {
  const app = await createTestApp(undefined, options);
  const make = (name: string, category: 'top' | 'bottom' | 'shoes', color: string) =>
    app.repositories.items.create({ name, category, color });
  await make('Blue tee', 'top', 'blue');
  await make('Black jeans', 'bottom', 'black');
  await make('Brown boots', 'shoes', 'brown');
  await app.closet.getState().load();
  return app;
}

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const search = async (text: string) => {
  await fireEvent.changeText(screen.getByLabelText('Search for a city'), text);
  await press('Search cities');
};

describe('Weather status on the outfit screen', () => {
  it('Location granted: shows the weather used for the suggestion', async () => {
    await renderWithApp(<OutfitSuggestion />, await appWithCloset({ weather: MILD }));
    expect(screen.queryByText(/^Weather/)).toBeNull();

    await press('Suggest outfit');

    expect(screen.getByText('Weather: 14 °C · 20% rain')).toBeTruthy();
    expect(screen.queryByLabelText('Search for a city')).toBeNull();
  });

  it('Location denied: asks the user to enter a city, and the outfit is still suggested', async () => {
    await renderWithApp(
      <OutfitSuggestion />,
      await appWithCloset({ weather: MILD, locationGranted: false }),
    );

    await press('Suggest outfit');

    expect(
      screen.getByText('Weather needs a location. Search for your city to use its weather.'),
    ).toBeTruthy();
    expect(screen.getByLabelText('Search for a city')).toBeTruthy();
    expect(screen.getByLabelText('Suggested outfit')).toBeTruthy();
  });

  it('Location denied: choosing a city suggests again with the weather for that city', async () => {
    const app = await appWithCloset({ weather: MILD, locationGranted: false });
    await renderWithApp(<OutfitSuggestion />, app);
    await press('Suggest outfit');

    await search('Ber');
    await press('Use Berlin, Germany');

    await waitFor(() => expect(screen.getByText('Weather: 14 °C · 20% rain')).toBeTruthy());
    expect(app.weatherClient.fetchCurrent).toHaveBeenCalledWith({
      latitude: 52.52,
      longitude: 13.405,
    });
    expect(screen.queryByLabelText('Search for a city')).toBeNull();
    expect(app.weather.getState().city).toEqual(BERLIN);
  });

  it('Recent cache: offline with 2 hour old weather, the saved weather and its age are shown', async () => {
    const app = await appWithCloset({ weather: MILD });
    await renderWithApp(<OutfitSuggestion />, app);
    await press('Suggest outfit');

    app.weatherClient.online = false;
    app.clock.now = new Date(app.clock.now.getTime() + 2 * 3_600_000);
    await press('Suggest outfit');

    expect(
      screen.getByText(
        'Weather: 14 °C · 20% rain. You are offline, so this is saved weather from 2 hours ago.',
      ),
    ).toBeTruthy();
  });

  it('Stale cache: offline with 10 hour old weather, the user is told weather is unavailable', async () => {
    const app = await appWithCloset({ weather: MILD });
    await renderWithApp(<OutfitSuggestion />, app);
    await press('Suggest outfit');

    app.weatherClient.online = false;
    app.clock.now = new Date(app.clock.now.getTime() + 10 * 3_600_000);
    await press('Suggest outfit');

    expect(screen.getByText('Weather is unavailable, so weather rules were skipped.')).toBeTruthy();
    expect(screen.queryByText(/saved weather/)).toBeNull();
    expect(screen.getByLabelText('Suggested outfit')).toBeTruthy();
  });

  it('Offline with no saved weather: tells the user weather is unavailable', async () => {
    await renderWithApp(<OutfitSuggestion />, await appWithCloset());

    await press('Suggest outfit');

    expect(screen.getByText('Weather is unavailable, so weather rules were skipped.')).toBeTruthy();
  });
});

describe('City search', () => {
  it('lists matching cities and remembers the one chosen', async () => {
    const app = await createTestApp(undefined, { weather: MILD });
    const onChosen = jest.fn();
    await renderWithApp(<CitySearch onChosen={onChosen} />, app);

    await search('Ber');

    expect(screen.getByRole('button', { name: 'Use Berlin, Germany' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Use Paris, Île-de-France, France' })).toBeTruthy();

    await press('Use Paris, Île-de-France, France');

    expect(app.weather.getState().city).toEqual(PARIS);
    expect(onChosen).toHaveBeenCalledWith(PARIS);
  });

  it('Request contents: sends only what was typed', async () => {
    const app = await createTestApp(undefined, { weather: MILD });
    await renderWithApp(<CitySearch />, app);

    await search('  Berlin ');

    expect(app.weatherClient.searchCities.mock.calls).toEqual([['Berlin']]);
  });

  it('says so when no city matches', async () => {
    const app = await createTestApp(undefined, { weather: MILD });
    app.weatherClient.searchCities.mockResolvedValueOnce([]);
    await renderWithApp(<CitySearch />, app);

    await search('Zzzz');

    expect(screen.getByText('No cities match "Zzzz".')).toBeTruthy();
  });

  it('says so when the search cannot run, for example offline', async () => {
    await renderWithApp(<CitySearch />, await createTestApp());

    await search('Berlin');

    expect(
      screen.getByText(
        'Could not search for cities. Check your internet connection and try again.',
      ),
    ).toBeTruthy();
  });

  it('asks for at least two letters instead of searching', async () => {
    const app = await createTestApp(undefined, { weather: MILD });
    await renderWithApp(<CitySearch />, app);

    await search('B');

    expect(screen.getByText('Type at least two letters of the city name.')).toBeTruthy();
    expect(app.weatherClient.searchCities).not.toHaveBeenCalled();
  });
});

describe('Weather settings', () => {
  it('says the device location is used until a city is chosen', async () => {
    await renderWithApp(<WeatherSettings />, await createTestApp());
    expect(screen.getByText('Weather uses your device location.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Use device location' })).toBeNull();
  });

  it('Change city: choosing a different city makes later suggestions use its weather', async () => {
    const app = await appWithCloset({ weather: MILD });
    await app.weather.getState().chooseCity(BERLIN);
    await renderWithApp(<WeatherSettings />, app);
    expect(screen.getByText('Weather uses Berlin, Germany.')).toBeTruthy();

    await search('Par');
    await press('Use Paris, Île-de-France, France');

    expect(screen.getByText('Weather uses Paris, Île-de-France, France.')).toBeTruthy();
    expect(
      screen.getByText('Later suggestions will use the weather for Paris, Île-de-France, France.'),
    ).toBeTruthy();
    await app.feedback.getState().suggest();
    expect(app.weatherClient.fetchCurrent).toHaveBeenLastCalledWith({
      latitude: 48.8566,
      longitude: 2.3522,
    });
  });

  it('Change city: the saved city is shown when the screen is opened again', async () => {
    const app = await appWithCloset({ weather: MILD });
    await app.repositories.settings.set('weather_city', JSON.stringify(BERLIN));
    await app.weather.getState().load();

    await renderWithApp(<WeatherSettings />, app);

    expect(screen.getByText('Weather uses Berlin, Germany.')).toBeTruthy();
  });

  it('goes back to the device location', async () => {
    const app = await appWithCloset({ weather: MILD });
    await app.weather.getState().chooseCity(BERLIN);
    await renderWithApp(<WeatherSettings />, app);

    await press('Use device location');

    expect(screen.getByText('Weather uses your device location.')).toBeTruthy();
    expect(screen.getByText('Later suggestions will use your device location.')).toBeTruthy();
    expect(app.weather.getState().city).toBeNull();
    expect(screen.queryByRole('button', { name: 'Use device location' })).toBeNull();
  });
});

describe('Home navigation (settings)', () => {
  it('opens settings', async () => {
    const onSettings = jest.fn();
    await renderWithApp(
      <HomeNavigation
        onSuggest={jest.fn()}
        onFavorites={jest.fn()}
        onHistory={jest.fn()}
        onSettings={onSettings}
      />,
      await createTestApp(),
    );

    await press('Settings');

    expect(onSettings).toHaveBeenCalledTimes(1);
  });
});
