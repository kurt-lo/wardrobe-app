import { createStore, type StoreApi } from 'zustand/vanilla';

import type { City } from '@/domain/city';
import type { Weather } from '@/domain/weather-rules';
import { weatherForRules, type WeatherOutcome } from '@/domain/weather-status';
import type { CitySearchResult, WeatherService } from '@/services/weather-service';

export interface WeatherState {
  /** The result of the latest weather request, or null before the first one. */
  outcome: WeatherOutcome | null;
  /** The city the user chose, or null when the device location is used. */
  city: City | null;

  /** Reads the saved city. */
  load(): Promise<void>;
  /** Fetches weather now (or falls back to saved weather) and keeps the outcome. */
  refresh(): Promise<WeatherOutcome>;
  searchCities(query: string): Promise<CitySearchResult>;
  /** Saves the city. Weather for it is fetched by the next `refresh`. */
  chooseCity(city: City): Promise<void>;
  selectDeviceLocation(): Promise<void>;
}

export function createWeatherStore(service: WeatherService): StoreApi<WeatherState> {
  return createStore<WeatherState>((set) => ({
    outcome: null,
    city: null,

    async load() {
      set({ city: await service.getCity() });
    },

    async refresh() {
      const outcome = await service.getWeather();
      set({ outcome });
      return outcome;
    },

    searchCities: (query) => service.searchCities(query),

    async chooseCity(city) {
      await service.chooseCity(city);
      // Any earlier outcome (such as "needs a city") is about the old choice.
      set({ city, outcome: null });
    },

    async selectDeviceLocation() {
      await service.selectDeviceLocation();
      set({ city: null, outcome: null });
    },
  }));
}

/** The weather source for outfit suggestions: null whenever weather rules must be skipped. */
export function weatherForSuggestions(
  store: StoreApi<WeatherState>,
): () => Promise<Weather | null> {
  return async () => weatherForRules(await store.getState().refresh());
}
