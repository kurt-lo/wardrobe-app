import { locationKey } from '@/domain/city';
import { createWeatherService } from '@/services/weather-service';

import {
  BERLIN,
  createFakeLocation,
  createFakeWeatherClient,
  createTestWeatherStore,
  DEVICE_POSITION,
  MILD,
  PARIS,
} from '../helpers/fake-weather';

const NOW = new Date('2026-06-15T12:00:00.000Z');
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000).toISOString();

async function setup(
  options: {
    client?: ReturnType<typeof createFakeWeatherClient>;
    location?: ReturnType<typeof createFakeLocation>;
  } = {},
) {
  const client = options.client ?? createFakeWeatherClient();
  const location = options.location ?? createFakeLocation();
  const { store } = await createTestWeatherStore();
  const service = createWeatherService({ client, location, store, now: () => NOW });
  return { client, location, store, service };
}

describe('Weather from device location', () => {
  it('Location granted: current weather for the device location is used', async () => {
    const { service, client } = await setup();

    expect(await service.getWeather()).toEqual({
      status: 'ok',
      weather: MILD,
      source: 'live',
      ageMinutes: 0,
    });
    expect(client.fetchCurrent).toHaveBeenCalledTimes(1);
  });

  it('keeps the last successful result with the time it was fetched', async () => {
    const { service, store } = await setup();
    await service.getWeather();

    expect(await store.loadCached(locationKey(DEVICE_POSITION))).toEqual({
      weather: MILD,
      fetchedAt: NOW.toISOString(),
    });
  });
});

describe('Manual city entry', () => {
  it('Location denied: the user is asked for a city and no weather is requested', async () => {
    const { service, client } = await setup({ location: createFakeLocation({ granted: false }) });

    expect(await service.getWeather()).toEqual({ status: 'needs_city' });
    expect(client.fetchCurrent).not.toHaveBeenCalled();
  });

  it('Location denied: weather for the chosen city is used, with no further permission prompt', async () => {
    const { service, client, location } = await setup({
      location: createFakeLocation({ granted: false }),
    });
    await service.getWeather();

    await service.chooseCity(BERLIN);
    const outcome = await service.getWeather();

    expect(outcome).toMatchObject({ status: 'ok', weather: MILD, source: 'live' });
    expect(client.fetchCurrent).toHaveBeenCalledWith({ latitude: 52.52, longitude: 13.405 });
    expect(location.requestPermission).toHaveBeenCalledTimes(1);
  });

  it('Location denied: does not ask for permission again on every request', async () => {
    const { service, location } = await setup({ location: createFakeLocation({ granted: false }) });

    await service.getWeather();
    await service.getWeather();

    expect(location.requestPermission).toHaveBeenCalledTimes(1);
  });

  it('asks for a city when permission is granted but no position can be found', async () => {
    const { service, client } = await setup({ location: createFakeLocation({ position: null }) });

    expect(await service.getWeather()).toEqual({ status: 'needs_city' });
    expect(client.fetchCurrent).not.toHaveBeenCalled();
  });

  it('Change city: later suggestions use the new city weather', async () => {
    const { service, client } = await setup();
    await service.chooseCity(BERLIN);
    await service.getWeather();

    await service.chooseCity(PARIS);
    await service.getWeather();

    expect(client.fetchCurrent.mock.calls).toEqual([
      [{ latitude: 52.52, longitude: 13.405 }],
      [{ latitude: 48.8566, longitude: 2.3522 }],
    ]);
    expect(await service.getCity()).toEqual(PARIS);
  });

  it('a chosen city is remembered by a new service on the same data', async () => {
    const { store, client, location } = await setup();
    await store.saveCity(BERLIN);

    const restarted = createWeatherService({ client, location, store, now: () => NOW });

    expect(await restarted.getCity()).toEqual(BERLIN);
    await restarted.getWeather();
    expect(client.fetchCurrent).toHaveBeenCalledWith({ latitude: 52.52, longitude: 13.405 });
  });

  it('Change city: choosing the device location again forgets the city and asks permission again', async () => {
    const location = createFakeLocation({ granted: false });
    const { service, client } = await setup({ location });
    await service.getWeather();
    expect(location.requestPermission).toHaveBeenCalledTimes(1);
    await service.chooseCity(BERLIN);

    location.granted = true;
    await service.selectDeviceLocation();
    const outcome = await service.getWeather();

    expect(await service.getCity()).toBeNull();
    expect(location.requestPermission).toHaveBeenCalledTimes(2);
    expect(outcome.status).toBe('ok');
    expect(client.fetchCurrent).toHaveBeenLastCalledWith(DEVICE_POSITION);
  });

  it('searches for cities by name and returns the matches', async () => {
    const { service, client } = await setup();

    expect(await service.searchCities('  Ber  ')).toEqual({
      status: 'ok',
      cities: [BERLIN, PARIS],
    });
    expect(client.searchCities).toHaveBeenCalledWith('Ber');
  });

  it('does not search for fewer than two characters', async () => {
    const { service, client } = await setup();

    expect(await service.searchCities(' B ')).toEqual({ status: 'ok', cities: [] });
    expect(await service.searchCities('')).toEqual({ status: 'ok', cities: [] });
    expect(client.searchCities).not.toHaveBeenCalled();
  });

  it('reports a failed city search instead of throwing, for example when offline', async () => {
    const { service } = await setup({ client: createFakeWeatherClient({ online: false }) });
    expect(await service.searchCities('Berlin')).toEqual({ status: 'failed' });
  });
});

describe('Cached weather offline', () => {
  async function offlineWith(cacheAgeHours: number | null) {
    const client = createFakeWeatherClient({ online: false });
    const app = await setup({ client });
    if (cacheAgeHours !== null) {
      await app.store.saveCached(locationKey(DEVICE_POSITION), {
        weather: { temperatureC: 8, rainProbability: 70 },
        fetchedAt: hoursAgo(cacheAgeHours),
      });
    }
    return app;
  }

  it('Recent cache: a 2 hour old result is used and its age is reported', async () => {
    const { service } = await offlineWith(2);

    expect(await service.getWeather()).toEqual({
      status: 'ok',
      weather: { temperatureC: 8, rainProbability: 70 },
      source: 'cache',
      ageMinutes: 120,
    });
  });

  it('Stale cache: a 10 hour old result is not used and weather is unavailable', async () => {
    const { service } = await offlineWith(10);
    expect(await service.getWeather()).toEqual({ status: 'unavailable', reason: 'stale_cache' });
  });

  it('is unavailable offline when nothing was ever cached', async () => {
    const { service } = await offlineWith(null);
    expect(await service.getWeather()).toEqual({ status: 'unavailable', reason: 'no_connection' });
  });

  it('does not use the cached weather of another location', async () => {
    const client = createFakeWeatherClient({ online: false });
    const { service, store } = await setup({ client });
    await store.saveCached(locationKey(BERLIN), { weather: MILD, fetchedAt: hoursAgo(1) });
    await service.chooseCity(PARIS);

    expect(await service.getWeather()).toEqual({ status: 'unavailable', reason: 'no_connection' });
  });

  it('goes back to live weather as soon as the device is online again', async () => {
    const client = createFakeWeatherClient({ online: false });
    const { service } = await setup({ client });
    expect((await service.getWeather()).status).toBe('unavailable');

    client.online = true;

    expect(await service.getWeather()).toMatchObject({ status: 'ok', source: 'live' });
  });

  it('uses a cached result for a chosen city while offline', async () => {
    const client = createFakeWeatherClient({ online: false });
    const { service, store } = await setup({ client });
    await store.saveCached(locationKey(BERLIN), { weather: MILD, fetchedAt: hoursAgo(5) });
    await service.chooseCity(BERLIN);

    expect(await service.getWeather()).toMatchObject({
      status: 'ok',
      source: 'cache',
      ageMinutes: 300,
    });
  });
});

describe('Only coordinates leave the device', () => {
  it('Request contents: a weather request holds the coordinates and nothing else', async () => {
    const { service, client } = await setup();
    await service.chooseCity(BERLIN);
    await service.getWeather();

    const [point] = client.fetchCurrent.mock.calls[0];
    expect(Object.keys(point).sort()).toEqual(['latitude', 'longitude']);
    expect(point).toEqual({ latitude: 52.52, longitude: 13.405 });
  });

  it('Request contents: a city search holds the search text and nothing else', async () => {
    const { service, client } = await setup();
    await service.searchCities('Berlin');

    expect(client.searchCities.mock.calls).toEqual([['Berlin']]);
  });

  it('Request contents: device location weather holds only the coordinates', async () => {
    const { service, client } = await setup();
    await service.getWeather();

    expect(client.fetchCurrent.mock.calls).toEqual([[DEVICE_POSITION]]);
  });
});
