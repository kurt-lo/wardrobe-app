import { createStore, type StoreApi } from 'zustand/vanilla';

import type { ItemRepository } from '@/data/item-repository';
import type { OutfitRepository } from '@/data/outfit-repository';
import type { RatingRepository } from '@/data/rating-repository';
import { loadRecentWearDays } from '@/data/recent-wear-settings';
import type { SettingsRepository } from '@/data/settings-repository';
import { loadThresholds } from '@/data/threshold-settings';
import type { Item, Outfit, Rating, RatingValue } from '@/domain/closet-types';
import { daysBetween, toLocalDateString } from '@/domain/dates';
import type { Occasion } from '@/domain/formality';
import {
  outfitKey,
  suggestOutfits,
  type SuggestedOutfit,
  type SuggestionResult,
} from '@/domain/outfit-engine';
import {
  buildProfile,
  NEUTRAL_PROFILE,
  profileSummaryText,
  summarizeProfile,
  type PreferenceProfile,
} from '@/domain/preference-profile';
import type { Weather } from '@/domain/weather-rules';
import type { AiService, RankOutcome } from '@/services/ai-service';

import type { ClosetState } from './closet-store';

export interface FeedbackDeps {
  outfits: Pick<OutfitRepository, 'create' | 'findByItemIds' | 'setFavorite' | 'list' | 'getMany'>;
  ratings: Pick<RatingRepository, 'create' | 'list' | 'delete'>;
  items: Pick<ItemRepository, 'update'>;
  settings: Pick<SettingsRepository, 'get' | 'set' | 'delete'>;
  closet: StoreApi<ClosetState>;
  /** Injected so tests control the date. */
  now: () => Date;
  /** Current weather, or null when there is none. Supplied by the weather service. */
  getWeather: () => Promise<Weather | null>;
  /** The optional AI ranking. Never blocks: it runs after the rule engine result is shown. */
  ai: Pick<AiService, 'rank' | 'isEnabled'>;
}

export interface FeedbackState {
  occasion: Occasion | null;
  /** The latest engine result, or null before the first request. */
  result: SuggestionResult | null;
  weather: Weather | null;
  /** Keys of outfits rejected since the last fresh request. */
  rejected: ReadonlySet<string>;
  ratings: Rating[];
  favorites: Outfit[];
  /** The stored outfit behind each rating, by id, so history can show names after items change. */
  historyOutfits: Record<string, Outfit>;
  /** A short confirmation of the last action, for the screen to show. */
  notice: string | null;
  /** The AI's one-sentence reason for an outfit, by outfit key. Empty without AI ranking. */
  aiReasons: Record<string, string>;
  /** Why the outfits did not come from the AI, when the user should know. */
  aiNotice: string | null;
  /** 'ranking' while an AI request is in flight. */
  aiStatus: 'idle' | 'ranking';

  load(): Promise<void>;
  /** Resolves when the AI request started by the latest `suggest` is finished. */
  settleAi(): Promise<void>;
  /** Loads the outfits that ratings refer to, for the history view. */
  loadHistory(): Promise<void>;
  setOccasion(occasion: Occasion | null): void;
  /** A fresh request: forgets earlier rejections. Resolves once the rule engine result is shown. */
  suggest(): Promise<void>;
  /** Saves the outfit as a favorite and records a liked rating for it, once. */
  saveFavorite(): Promise<void>;
  /** Records a worn rating for today and updates each item's last worn date. */
  logWorn(): Promise<void>;
  /** Records a disliked rating and moves on to the next outfit. */
  reject(): Promise<void>;
  removeFavorite(outfitId: string): Promise<void>;
  deleteRating(ratingId: string): Promise<void>;
  /** The preference profile, rebuilt only when ratings, items or the date change. */
  getProfile(): PreferenceProfile;
}

const AI_UNAVAILABLE_NOTICE = 'AI was unavailable, so these outfits come from the rule engine.';
const AI_CAP_NOTICE = 'The daily AI limit was reached, so these outfits come from the rule engine.';

export const currentOutfit = (state: Pick<FeedbackState, 'result'>): SuggestedOutfit | null =>
  state.result?.kind === 'ok' ? state.result.outfits[0] : null;

export function createFeedbackStore(deps: FeedbackDeps): StoreApi<FeedbackState> {
  // Each fresh request gets a number. An AI answer for an older number arrives too late and is dropped.
  let generation = 0;
  // Outfit keys in the order the AI chose, applied to every later result until the next fresh request.
  let aiOrder: string[] = [];
  let aiTask: Promise<void> = Promise.resolve();
  let profileCache: {
    ratings: Rating[];
    items: Item[];
    day: string;
    profile: PreferenceProfile;
  } | null = null;

  return createStore<FeedbackState>((set, get) => {
    const today = () => toLocalDateString(deps.now());

    const refresh = async () => {
      const [ratings, favorites] = await Promise.all([
        deps.ratings.list(),
        deps.outfits.list({ favoritesOnly: true }),
      ]);
      set({ ratings, favorites });
    };

    const getProfile = (): PreferenceProfile => {
      const { ratings } = get();
      const { items } = deps.closet.getState();
      const day = today();
      if (
        profileCache &&
        profileCache.ratings === ratings &&
        profileCache.items === items &&
        profileCache.day === day
      ) {
        return profileCache.profile;
      }
      const profile =
        ratings.length === 0
          ? NEUTRAL_PROFILE
          : buildProfile(ratings, new Map(items.map((item) => [item.id, item])), deps.now());
      profileCache = { ratings, items, day, profile };
      return profile;
    };

    /** Runs the engine against the current closet, settings, history and ratings. */
    const regenerate = async () => {
      const [thresholds, windowDays] = await Promise.all([
        loadThresholds(deps.settings),
        loadRecentWearDays(deps.settings),
      ]);
      const now = deps.now();
      const todayString = toLocalDateString(now);
      const wornOutfitKeys = new Set(
        get()
          .ratings.filter(
            (rating) =>
              rating.value === 'worn' && daysBetween(rating.ratedOn, todayString) <= windowDays,
          )
          .map((rating) => outfitKey(rating.itemIds.map((id) => ({ id })))),
      );
      const { occasion, weather, rejected } = get();

      const suggested = suggestOutfits({
        items: deps.closet.getState().items,
        weather,
        occasion,
        season: null, // not decided yet: see the season note in the group 5 summary
        thresholds,
        now,
        rejected,
        recentWear: { windowDays, wornOutfitKeys },
        profile: getProfile(),
      });
      set({ result: orderByAi(suggested) });
    };

    /** Moves the outfits the AI ranked to the front, in its order. Others keep the rule order. */
    function orderByAi(result: SuggestionResult): SuggestionResult {
      if (result.kind !== 'ok' || aiOrder.length === 0) return result;
      const position = new Map(aiOrder.map((key, index) => [key, index]));
      const outfits = [...result.outfits].sort(
        (a, b) => (position.get(a.key) ?? aiOrder.length) - (position.get(b.key) ?? aiOrder.length),
      );
      return { ...result, outfits };
    }

    /** Asks the AI to rank the outfits on screen. Runs in the background and never throws. */
    const rankWithAi = async (id: number) => {
      const { result, weather, occasion } = get();
      if (result?.kind !== 'ok') return;
      let outcome: RankOutcome;
      try {
        outcome = await deps.ai.rank(
          result.outfits,
          { weather, occasion },
          profileSummaryText(summarizeProfile(getProfile())),
        );
      } catch {
        outcome = { status: 'failed', reason: 'error' };
      }
      if (id !== generation) return; // the user asked again, and that request owns the state

      if (outcome.status === 'ranked') {
        aiOrder = outcome.outfits.map((outfit) => outfit.key);
        set({
          aiReasons: outcome.reasons,
          aiNotice: null,
          result: orderByAi(get().result ?? result),
        });
      } else if (outcome.status === 'skipped') {
        set({ aiNotice: outcome.reason === 'cap_reached' ? AI_CAP_NOTICE : null });
      } else {
        set({ aiNotice: AI_UNAVAILABLE_NOTICE });
      }
      set({ aiStatus: 'idle' });
    };

    /** Stores the outfit on screen (once, however many actions are taken on it). */
    const persistCurrent = async (): Promise<{ outfit: Outfit; shown: SuggestedOutfit } | null> => {
      const shown = currentOutfit(get());
      if (!shown) return null;
      const itemIds = shown.items.map((item) => item.id);
      const outfit =
        (await deps.outfits.findByItemIds(itemIds)) ??
        (await deps.outfits.create({ occasion: get().occasion, itemIds }));
      return { outfit, shown };
    };

    const rate = async (value: RatingValue, outfit: Outfit, shown: SuggestedOutfit) => {
      const { weather, occasion } = get();
      await deps.ratings.create({
        value,
        outfitId: outfit.id,
        itemIds: shown.items.map((item) => item.id),
        context: {
          temperatureC: weather?.temperatureC ?? null,
          rainProbability: weather?.rainProbability ?? null,
          occasion,
        },
        ratedOn: today(),
      });
    };

    return {
      occasion: null,
      result: null,
      weather: null,
      rejected: new Set<string>(),
      ratings: [],
      favorites: [],
      historyOutfits: {},
      notice: null,
      aiReasons: {},
      aiNotice: null,
      aiStatus: 'idle',

      load: refresh,
      settleAi: () => aiTask,

      async loadHistory() {
        await refresh();
        const ids = [...new Set(get().ratings.flatMap((rating) => rating.outfitId ?? []))];
        const outfits = await deps.outfits.getMany(ids);
        set({ historyOutfits: Object.fromEntries(outfits.map((outfit) => [outfit.id, outfit])) });
      },
      getProfile,

      setOccasion: (occasion) => set({ occasion }),

      async suggest() {
        generation += 1;
        const id = generation;
        aiOrder = [];
        set({
          rejected: new Set(),
          notice: null,
          aiReasons: {},
          aiNotice: null,
          aiStatus: 'idle',
          weather: await deps.getWeather(),
        });
        if (id !== generation) return; // a newer request started while the weather was loading
        await regenerate();
        // Not awaited: the rule engine result is already on screen and the AI only reorders it.
        let aiIsOn = false;
        try {
          aiIsOn = await deps.ai.isEnabled();
        } catch {
          // The key store could not be read: say so, rather than silently going without AI.
          if (id === generation) set({ aiNotice: AI_UNAVAILABLE_NOTICE });
        }
        if (aiIsOn && id === generation) {
          set({ aiStatus: 'ranking' });
          aiTask = rankWithAi(id);
        }
      },

      async saveFavorite() {
        const stored = await persistCurrent();
        if (!stored) return;
        if (!stored.outfit.isFavorite) {
          await deps.outfits.setFavorite(stored.outfit.id, true);
          await rate('liked', stored.outfit, stored.shown);
        }
        await refresh();
        set({ notice: 'Saved to favorites.' });
      },

      async logWorn() {
        const stored = await persistCurrent();
        if (!stored) return;
        const wornOn = today();
        await rate('worn', stored.outfit, stored.shown);
        for (const item of stored.shown.items) {
          await deps.items.update(item.id, { lastWornOn: wornOn });
        }
        await deps.closet.getState().load();
        await refresh();
        set({ notice: 'Logged as worn today.' });
        await regenerate();
      },

      async reject() {
        const stored = await persistCurrent();
        if (!stored) return;
        await rate('disliked', stored.outfit, stored.shown);
        await refresh();
        set({ rejected: new Set([...get().rejected, stored.shown.key]), notice: null });
        await regenerate();
      },

      async removeFavorite(outfitId) {
        await deps.outfits.setFavorite(outfitId, false);
        await refresh();
      },

      async deleteRating(ratingId) {
        await deps.ratings.delete(ratingId);
        await refresh();
        if (get().result) await regenerate();
      },
    };
  });
}
