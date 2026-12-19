import { createWeatherService } from '@/services/weather-service';
import { createWeatherStore, weatherForSuggestions } from '@/state/weather-store';

import {
  BERLIN,
  createFakeLocation,
  createFakeWeatherClient,
  createTestWeatherStore,
  MILD,
  PARIS,
} from '../helpers/fake-weather';

async function setup(
  options: { online?: boolean; granted?: boolean; savedCity?: typeof BERLIN } = {},
) {
  const client = createFakeWeatherClient({ online: options.online });
  const location = createFakeLocation({ granted: options.granted });
  const { store: storage } = await createTestWeatherStore();
  if (options.savedCity) await storage.saveCity(options.savedCity);
  const service = createWeatherService({
    client,
    location,
    store: storage,
    now: () => new Date('2026-06-15T12:00:00.000Z'),
  });
  const store = createWeatherStore(service);
  return { store, client, location, service };
}

describe('weather store', () => {
  it('starts with nothing known and loads the saved city', async () => {
    const { store } = await setup({ savedCity: BERLIN });
    expect(store.getState().outcome).toBeNull();
    expect(store.getState().city).toBeNull();

    await store.getState().load();

    expect(store.getState().city).toEqual(BERLIN);
  });

  it('Location granted: refreshing keeps the latest outcome for the screens', async () => {
    const { store } = await setup();

    const outcome = await store.getState().refresh();

    expect(outcome).toMatchObject({ status: 'ok', source: 'live', weather: MILD });
    expect(store.getState().outcome).toBe(outcome);
  });

  it('Location denied: the outcome asks for a city, and choosing one clears that request', async () => {
    const { store } = await setup({ granted: false });
    await store.getState().refresh();
    expect(store.getState().outcome).toEqual({ status: 'needs_city' });

    await store.getState().chooseCity(BERLIN);

    expect(store.getState().city).toEqual(BERLIN);
    expect(store.getState().outcome).toBeNull();
    expect((await store.getState().refresh()).status).toBe('ok');
  });

  it('Change city: the new city is kept and used by the next refresh', async () => {
    const { store, client } = await setup({ savedCity: BERLIN });
    await store.getState().load();

    await store.getState().chooseCity(PARIS);
    await store.getState().refresh();

    expect(store.getState().city).toEqual(PARIS);
    expect(client.fetchCurrent).toHaveBeenCalledWith({ latitude: 48.8566, longitude: 2.3522 });
  });

  it('goes back to the device location', async () => {
    const { store, client } = await setup({ savedCity: BERLIN });
    await store.getState().load();

    await store.getState().selectDeviceLocation();
    await store.getState().refresh();

    expect(store.getState().city).toBeNull();
    expect(client.fetchCurrent).toHaveBeenCalledWith({ latitude: 40.7128, longitude: -74.006 });
  });

  it('searches for cities through the service', async () => {
    const { store } = await setup();
    expect(await store.getState().searchCities('Ber')).toEqual({
      status: 'ok',
      cities: [BERLIN, PARIS],
    });
  });

  it('gives suggestions the weather only when there is a usable result', async () => {
    const online = await setup();
    expect(await weatherForSuggestions(online.store)()).toEqual(MILD);

    const offline = await setup({ online: false });
    expect(await weatherForSuggestions(offline.store)()).toBeNull();
    expect(offline.store.getState().outcome).toEqual({
      status: 'unavailable',
      reason: 'no_connection',
    });

    const denied = await setup({ granted: false });
    expect(await weatherForSuggestions(denied.store)()).toBeNull();
  });
});
