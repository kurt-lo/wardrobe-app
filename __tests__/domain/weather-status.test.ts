import {
  cacheAgeMinutes,
  CACHE_MAX_AGE_MINUTES,
  describeWeather,
  formatAge,
  isCacheUsable,
  weatherForRules,
  type WeatherOutcome,
} from '@/domain/weather-status';

const NOW = new Date('2026-06-15T12:00:00.000Z');
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();

describe('Cached weather offline (rules)', () => {
  it('Recent cache: a result 2 hours old is usable and its age is 120 minutes', () => {
    const age = cacheAgeMinutes(minutesAgo(120), NOW);
    expect(age).toBe(120);
    expect(isCacheUsable(age)).toBe(true);
  });

  it('Stale cache: a result 10 hours old is not usable', () => {
    expect(isCacheUsable(cacheAgeMinutes(minutesAgo(600), NOW))).toBe(false);
  });

  it('is usable just under 6 hours and not usable at exactly 6 hours', () => {
    expect(CACHE_MAX_AGE_MINUTES).toBe(360);
    expect(isCacheUsable(359)).toBe(true);
    expect(isCacheUsable(360)).toBe(false);
  });

  it('counts whole minutes and never goes negative if the clock moved back', () => {
    expect(cacheAgeMinutes(new Date(NOW.getTime() - 90_000).toISOString(), NOW)).toBe(1);
    expect(cacheAgeMinutes(minutesAgo(-30), NOW)).toBe(0);
  });

  it('treats a time that cannot be read as unusable', () => {
    expect(isCacheUsable(cacheAgeMinutes('not a date', NOW))).toBe(false);
  });
});

describe('formatAge', () => {
  it.each([
    [0, 'just now'],
    [1, '1 minute ago'],
    [45, '45 minutes ago'],
    [60, '1 hour ago'],
    [119, '1 hour ago'],
    [120, '2 hours ago'],
    [359, '5 hours ago'],
  ])('%i minutes reads as "%s"', (minutes, text) => {
    expect(formatAge(minutes)).toBe(text);
  });
});

describe('weather outcomes', () => {
  const live: WeatherOutcome = {
    status: 'ok',
    weather: { temperatureC: 14.4, rainProbability: 20 },
    source: 'live',
    ageMinutes: 0,
  };
  const cached: WeatherOutcome = { ...live, source: 'cache', ageMinutes: 120 };

  it('gives the rule engine the weather only when there is a usable result', () => {
    expect(weatherForRules(live)).toEqual({ temperatureC: 14.4, rainProbability: 20 });
    expect(weatherForRules(cached)).toEqual({ temperatureC: 14.4, rainProbability: 20 });
    expect(weatherForRules({ status: 'needs_city' })).toBeNull();
    expect(weatherForRules({ status: 'unavailable', reason: 'stale_cache' })).toBeNull();
  });

  it('describes live weather without an age', () => {
    expect(describeWeather(live)).toBe('Weather: 14 °C · 20% rain');
  });

  it('Recent cache: describes cached weather and shows its age', () => {
    expect(describeWeather(cached)).toBe(
      'Weather: 14 °C · 20% rain. You are offline, so this is saved weather from 2 hours ago.',
    );
  });

  it('Stale cache: tells the user weather is unavailable and that its rules were skipped', () => {
    expect(describeWeather({ status: 'unavailable', reason: 'stale_cache' })).toBe(
      'Weather is unavailable, so weather rules were skipped.',
    );
    expect(describeWeather({ status: 'unavailable', reason: 'no_connection' })).toBe(
      'Weather is unavailable, so weather rules were skipped.',
    );
  });

  it('Location denied: asks the user to enter a city', () => {
    expect(describeWeather({ status: 'needs_city' })).toBe(
      'Weather needs a location. Search for your city to use its weather.',
    );
  });
});
