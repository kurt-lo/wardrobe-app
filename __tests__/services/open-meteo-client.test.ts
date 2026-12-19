import { createOpenMeteoClient } from '@/services/open-meteo-client';

type FetchFn = typeof fetch;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

/** A scripted fetch. Nothing here reaches the network. */
function fakeFetch(respond: () => Response | Promise<Response>) {
  const fn = jest.fn(async (_url: string | URL | Request, _init?: RequestInit) => respond());
  return fn as jest.MockedFunction<FetchFn>;
}

const forecastBody = {
  current: { time: '2026-06-15T12:00', temperature_2m: 14.4 },
  hourly: { time: ['2026-06-15T12:00'], precipitation_probability: [35] },
};

const requestedUrl = (fn: jest.MockedFunction<FetchFn>) => new URL(String(fn.mock.calls[0][0]));

describe('Open-Meteo client: weather', () => {
  it('reads the current temperature and this hour rain probability', async () => {
    const fetchFn = fakeFetch(() => jsonResponse(forecastBody));
    const weather = await createOpenMeteoClient({ fetch: fetchFn }).fetchCurrent({
      latitude: 52.52,
      longitude: 13.405,
    });

    expect(weather).toEqual({ temperatureC: 14.4, rainProbability: 35 });
  });

  it('Request contents: sends only rounded coordinates and the fields it wants, no key', async () => {
    const fetchFn = fakeFetch(() => jsonResponse(forecastBody));
    await createOpenMeteoClient({ fetch: fetchFn }).fetchCurrent({
      latitude: 52.5200066,
      longitude: 13.404954,
    });

    const url = requestedUrl(fetchFn);
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      latitude: '52.52',
      longitude: '13.40',
      current: 'temperature_2m',
      hourly: 'precipitation_probability',
      forecast_hours: '1',
      timezone: 'auto',
    });
    expect(fetchFn.mock.calls[0][1]?.headers).toBeUndefined();
    expect(fetchFn.mock.calls[0][1]?.body).toBeUndefined();
  });

  it.each([
    ['an error status', () => jsonResponse({ reason: 'busy' }, 503)],
    ['no temperature', () => jsonResponse({ ...forecastBody, current: {} })],
    [
      'no rain probability',
      () => jsonResponse({ ...forecastBody, hourly: { precipitation_probability: [null] } }),
    ],
    ['no hourly data', () => jsonResponse({ current: forecastBody.current })],
    ['a body that is not JSON', () => new Response('<html>', { status: 200 })],
  ])('rejects %s, so the service falls back to saved weather', async (_name, respond) => {
    const client = createOpenMeteoClient({ fetch: fakeFetch(respond) });
    await expect(client.fetchCurrent({ latitude: 1, longitude: 2 })).rejects.toThrow();
  });

  it('passes a network failure on as a rejection', async () => {
    const fetchFn = fakeFetch(() => {
      throw new TypeError('Network request failed');
    });
    await expect(
      createOpenMeteoClient({ fetch: fetchFn }).fetchCurrent({ latitude: 1, longitude: 2 }),
    ).rejects.toThrow('Network request failed');
  });

  it('gives up after the timeout instead of waiting on a hung connection', async () => {
    jest.useFakeTimers();
    try {
      const hung = jest.fn(
        (_url: string | URL | Request, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
          }),
      ) as jest.MockedFunction<FetchFn>;
      const pending = createOpenMeteoClient({ fetch: hung, timeoutMs: 5000 }).fetchCurrent({
        latitude: 1,
        longitude: 2,
      });
      const outcome = expect(pending).rejects.toThrow('aborted');

      await jest.advanceTimersByTimeAsync(5000);
      await outcome;
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('Open-Meteo client: city search', () => {
  const geocodingBody = {
    results: [
      {
        id: 1,
        name: 'Berlin',
        latitude: 52.52437,
        longitude: 13.41053,
        country: 'Germany',
        admin1: 'State of Berlin',
        population: 3426354,
        timezone: 'Europe/Berlin',
      },
      { id: 2, name: 'Nowhere', latitude: 1, longitude: 2 },
      { id: 3, name: '', latitude: 1, longitude: 2 },
      { id: 4, name: 'Broken', latitude: 'north', longitude: 2 },
    ],
  };

  it('Request contents: sends only the search text, a count and a language', async () => {
    const fetchFn = fakeFetch(() => jsonResponse(geocodingBody));
    await createOpenMeteoClient({ fetch: fetchFn }).searchCities('Berlin');

    const url = requestedUrl(fetchFn);
    expect(url.origin + url.pathname).toBe('https://geocoding-api.open-meteo.com/v1/search');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      name: 'Berlin',
      count: '8',
      language: 'en',
      format: 'json',
    });
  });

  it('encodes the search text safely', async () => {
    const fetchFn = fakeFetch(() => jsonResponse({}));
    await createOpenMeteoClient({ fetch: fetchFn }).searchCities('São Paulo & co=1');
    expect(requestedUrl(fetchFn).searchParams.get('name')).toBe('São Paulo & co=1');
    expect([...requestedUrl(fetchFn).searchParams.keys()]).not.toContain('co');
  });

  it('keeps only the fields the app needs and skips unusable results', async () => {
    const cities = await createOpenMeteoClient({
      fetch: fakeFetch(() => jsonResponse(geocodingBody)),
    }).searchCities('Berlin');

    expect(cities).toEqual([
      {
        name: 'Berlin',
        region: 'State of Berlin',
        country: 'Germany',
        latitude: 52.52437,
        longitude: 13.41053,
      },
      { name: 'Nowhere', region: null, country: null, latitude: 1, longitude: 2 },
    ]);
  });

  it('returns no cities when nothing matches', async () => {
    const client = createOpenMeteoClient({ fetch: fakeFetch(() => jsonResponse({})) });
    expect(await client.searchCities('zzqqxx')).toEqual([]);
  });

  it('rejects an error status', async () => {
    const client = createOpenMeteoClient({ fetch: fakeFetch(() => jsonResponse({}, 500)) });
    await expect(client.searchCities('Berlin')).rejects.toThrow();
  });
});
