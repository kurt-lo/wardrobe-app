import fs from 'node:fs';
import path from 'node:path';

import {
  CATEGORIES,
  COMMON_COLORS,
  FORMALITIES,
  SEASONS,
  WEATHER_TAGS,
  type Category,
  type Item,
} from '@/domain/closet-types';

import { makeItem, suggestOk } from '../helpers/engine-fixtures';

const SPEED_BUDGET_MS = 300;

/** 500 active items spread across every category, with varied colors, formality and tags. */
function closetOf500(): Item[] {
  const counts: Record<Category, number> = {
    top: 140,
    bottom: 110,
    dress: 20,
    outerwear: 60,
    shoes: 90,
    accessory: 80,
  };
  const items: Item[] = [];
  for (const category of CATEGORIES) {
    for (let i = 0; i < counts[category]; i++) {
      const n = items.length;
      items.push(
        makeItem({
          id: `${category}-${String(i).padStart(3, '0')}`,
          category,
          color: COMMON_COLORS[n % COMMON_COLORS.length],
          formality: n % 5 === 0 ? null : FORMALITIES[n % FORMALITIES.length],
          seasons: n % 3 === 0 ? [] : [SEASONS[n % SEASONS.length]],
          weatherTags: n % 7 === 0 ? [WEATHER_TAGS[n % WEATHER_TAGS.length]] : [],
        }),
      );
    }
  }
  return items;
}

function median(values: number[]): number {
  return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
}

function timeSuggestions(overrides: Parameters<typeof suggestOk>[1]): number {
  const closet = closetOf500();
  suggestOk(closet, overrides); // warm-up, so one-time JIT cost is not counted
  const runs = Array.from({ length: 5 }, () => {
    const start = performance.now();
    suggestOk(closet, overrides);
    return performance.now() - start;
  });
  return median(runs);
}

describe('Suggestion speed', () => {
  it('Suggestion speed: 500 active items give suggestions within 300 ms (mild weather, no occasion)', () => {
    expect(closetOf500().filter((item) => item.status === 'active')).toHaveLength(500);
    const elapsed = timeSuggestions({ weather: { temperatureC: 18, rainProbability: 60 } });
    expect(elapsed).toBeLessThan(SPEED_BUDGET_MS);
  });

  it('Suggestion speed: also within 300 ms on a cold day, when outerwear is required', () => {
    expect(timeSuggestions({ weather: { temperatureC: 3, rainProbability: 0 } })).toBeLessThan(
      SPEED_BUDGET_MS,
    );
  });

  it('Suggestion speed: also within 300 ms with no weather and an occasion selected', () => {
    expect(timeSuggestions({ occasion: 'work', season: 'spring' })).toBeLessThan(SPEED_BUDGET_MS);
  });

  it('returns a full page of outfits from the 500 items', () => {
    const { outfits } = suggestOk(closetOf500(), {
      weather: { temperatureC: 18, rainProbability: 0 },
    });
    expect(outfits).toHaveLength(20);
  });
});

describe('Offline operation', () => {
  it('Airplane mode: suggestions are still produced from the closet and cached weather with no network', () => {
    const offline = jest.fn(() => Promise.reject(new Error('Network request failed')));
    const originalFetch = globalThis.fetch;
    globalThis.fetch = offline as unknown as typeof fetch;
    try {
      const cachedWeather = { temperatureC: 12, rainProbability: 30 };

      const result = suggestOk(closetOf500(), { weather: cachedWeather });

      expect(result.outfits.length).toBeGreaterThan(0);
      expect(offline).not.toHaveBeenCalled();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('Airplane mode: suggestions are still produced when there is no weather at all', () => {
    expect(suggestOk(closetOf500(), { weather: null }).weatherUsed).toBe(false);
  });

  describe('the domain layer cannot reach the network or the AI provider', () => {
    const domainDirectory = path.join(__dirname, '..', '..', 'domain');
    const files = fs.readdirSync(domainDirectory).filter((file) => file.endsWith('.ts'));

    it('has files to check', () => {
      expect(files.length).toBeGreaterThan(5);
    });

    it.each(files)('%s imports only from the domain and uses no network API', (file) => {
      const source = fs.readFileSync(path.join(domainDirectory, file), 'utf8');
      const imports = [...source.matchAll(/from\s+'([^']+)'/g)].map((match) => match[1]);

      for (const specifier of imports) {
        expect(specifier.startsWith('./')).toBe(true); // no react, expo, services/ or data/
      }
      expect(source).not.toMatch(/\b(fetch|XMLHttpRequest|WebSocket|axios)\b/);
    });
  });
});
