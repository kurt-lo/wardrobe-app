import { CATEGORIES, type Category, type Item, type Season } from './closet-types';
import { isEligibleForSuggestions } from './closet-filter';
import { assessColors } from './color-rules';
import { formalityFit, isFormalityConsistent, matchesOccasion, type Occasion } from './formality';
import {
  DEFAULT_THRESHOLDS,
  isItemBlockedByWeather,
  outerwearRule,
  rainFit,
  type Weather,
  type WeatherThresholds,
} from './weather-rules';

// ---------------------------------------------------------------------------------------------
// Tuning constants. Fixed on purpose: the same inputs must always give the same result.
// ---------------------------------------------------------------------------------------------

/** Integer weights of the five score parts. */
export const SCORE_WEIGHTS = {
  formality: 2,
  weather: 4,
  color: 3,
  recentWear: 1,
  preference: 1,
} as const;

/** Candidates kept per slot, ranked by item-level score, before outfits are combined. */
export const PRUNE_TOP_N = 12;
/** Wider pass used once if pruning left no valid outfit. */
export const FALLBACK_PRUNE_TOP_N = 24;
/** At most this many accessories, never two of the same type. */
export const MAX_ACCESSORIES = 2;
export const DEFAULT_RESULT_LIMIT = 20;

// ---------------------------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------------------------

export interface ScoreBreakdown {
  formality: number;
  weather: number;
  color: number;
  recentWear: number;
  preference: number;
}

export interface SuggestedOutfit {
  /** Ordered by category: top, bottom, dress, outerwear, shoes, accessory. */
  items: Item[];
  /** Sorted item ids joined with '|'. Identifies the outfit, for example to remember a rejection. */
  key: string;
  score: number;
  breakdown: ScoreBreakdown;
}

export type NoValidOutfitReason =
  | 'missing'
  | 'blocked_by_season'
  | 'blocked_by_weather'
  | 'blocked_by_occasion'
  | 'no_compatible_combination'
  | 'all_rejected';

/** Returned instead of an empty list, so the UI can say what is wrong. */
export interface NoValidOutfit {
  kind: 'no_valid_outfit';
  /** The category that is missing or blocked, or null when every category exists but none combine. */
  missing: Category | null;
  reason: NoValidOutfitReason;
  message: string;
}

export interface OutfitSuggestions {
  kind: 'ok';
  outfits: SuggestedOutfit[];
  /** False when there was no weather, so the UI can tell the user weather was not used. */
  weatherUsed: boolean;
}

export type SuggestionResult = OutfitSuggestions | NoValidOutfit;

export interface EngineInput {
  items: readonly Item[];
  weather: Weather | null;
  occasion: Occasion | null;
  /** The current season. Null skips the season check. */
  season: Season | null;
  thresholds?: WeatherThresholds;
  /** Injected so results never depend on the clock. */
  now: Date;
  /** Keys of outfits the user already rejected. */
  rejected?: ReadonlySet<string>;
  limit?: number;
  pruneTopN?: number;
  /** Recent-wear score part (zero or negative). Defaults to none. */
  recentWearScore?: (items: readonly Item[], now: Date) => number;
  /** Preference-profile score part. Defaults to none. */
  preferenceScore?: (items: readonly Item[], now: Date) => number;
  /** Items map to a type so two accessories of one type are never combined. Default: all distinct. */
  accessoryTypeOf?: (item: Item) => string;
}

// ---------------------------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------------------------

const NOUN_PHRASE: Record<Category, string> = {
  top: 'tops are',
  bottom: 'bottoms are',
  dress: 'dresses are',
  outerwear: 'outerwear is',
  shoes: 'shoes are',
  accessory: 'accessories are',
};

const CAUSE_TEXT = {
  blocked_by_season: 'for this season',
  blocked_by_weather: 'for the current weather',
  blocked_by_occasion: 'for this occasion',
} as const;

function noValid(
  missing: Category | null,
  reason: NoValidOutfitReason,
  message: string,
): NoValidOutfit {
  return { kind: 'no_valid_outfit', missing, reason, message };
}

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

export function outfitKey(items: readonly Pick<Item, 'id'>[]): string {
  return items
    .map((item) => item.id)
    .sort()
    .join('|');
}

const byCategoryOrder = (a: Item, b: Item) =>
  CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || (a.id < b.id ? -1 : 1);

type Exclusion = 'status' | 'season' | 'weather' | 'occasion';

interface Candidate {
  item: Item;
  /** Item-level score, used only to rank and prune a slot. */
  rank: number;
}

const compareCandidates = (a: Candidate, b: Candidate) =>
  b.rank - a.rank || (a.item.id < b.item.id ? -1 : 1);

// ---------------------------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------------------------

export function suggestOutfits(input: EngineInput): SuggestionResult {
  const thresholds = input.thresholds ?? DEFAULT_THRESHOLDS;
  const { weather, occasion, season } = input;
  const limit = input.limit ?? DEFAULT_RESULT_LIMIT;
  const pruneTopN = input.pruneTopN ?? PRUNE_TOP_N;

  const exclusionOf = (item: Item): Exclusion | null => {
    if (!isEligibleForSuggestions(item)) return 'status';
    if (season !== null && item.seasons.length > 0 && !item.seasons.includes(season)) {
      return 'season';
    }
    if (isItemBlockedByWeather(item, weather, thresholds)) return 'weather';
    if (!matchesOccasion(item, occasion)) return 'occasion';
    return null;
  };

  // Sort items into slots, remembering why each category lost items.
  const slots = new Map<Category, Candidate[]>(CATEGORIES.map((category) => [category, []]));
  const active = new Map<Category, number>(CATEGORIES.map((category) => [category, 0]));
  const lost = new Map<Category, Map<Exclusion, number>>(
    CATEGORIES.map((category) => [category, new Map()]),
  );
  for (const item of input.items) {
    const exclusion = exclusionOf(item);
    if (exclusion !== 'status') active.set(item.category, (active.get(item.category) ?? 0) + 1);
    if (exclusion === null) {
      const rank =
        SCORE_WEIGHTS.formality * formalityFit(item, occasion) +
        SCORE_WEIGHTS.weather * rainFit(item, weather);
      slots.get(item.category)?.push({ item, rank });
    } else if (exclusion !== 'status') {
      const counts = lost.get(item.category);
      counts?.set(exclusion, (counts.get(exclusion) ?? 0) + 1);
    }
  }
  for (const candidates of slots.values()) candidates.sort(compareCandidates);
  const slot = (category: Category) => slots.get(category) ?? [];

  // Name the category that is missing, or blocked and why.
  const explain = (category: Category): NoValidOutfit => {
    if ((active.get(category) ?? 0) === 0) {
      return noValid(category, 'missing', `No ${NOUN_PHRASE[category]} available.`);
    }
    const counts = lost.get(category) ?? new Map<Exclusion, number>();
    const cause = (['season', 'weather', 'occasion'] as const).find((key) => counts.has(key));
    const reason = cause ? (`blocked_by_${cause}` as const) : 'missing';
    const suffix = cause ? ` ${CAUSE_TEXT[`blocked_by_${cause}` as const]}` : '';
    return noValid(category, reason, `No ${NOUN_PHRASE[category]} available${suffix}.`);
  };

  const outerwear = outerwearRule(weather, thresholds);
  const hasBase = slot('dress').length > 0 || (slot('top').length > 0 && slot('bottom').length > 0);
  if (!hasBase) {
    return explain(slot('top').length === 0 ? 'top' : 'bottom');
  }
  if (slot('shoes').length === 0) return explain('shoes');
  if (outerwear === 'required' && slot('outerwear').length === 0) return explain('outerwear');

  // Combine the core slots: (dress | top + bottom) + shoes + outerwear if called for.
  const scoreOf = (items: readonly Item[], pairs: number): ScoreBreakdown => ({
    formality: items.reduce((sum, item) => sum + formalityFit(item, occasion), 0),
    weather: items.reduce((sum, item) => sum + rainFit(item, weather), 0),
    color: pairs === 0 ? 0 : -pairs,
    recentWear: Math.round(input.recentWearScore?.(items, input.now) ?? 0),
    preference: Math.round(input.preferenceScore?.(items, input.now) ?? 0),
  });
  const totalOf = (b: ScoreBreakdown) =>
    SCORE_WEIGHTS.formality * b.formality +
    SCORE_WEIGHTS.weather * b.weather +
    SCORE_WEIGHTS.color * b.color +
    SCORE_WEIGHTS.recentWear * b.recentWear +
    SCORE_WEIGHTS.preference * b.preference;

  const buildCores = (topN: number): SuggestedOutfit[] => {
    const take = (category: Category) =>
      slot(category)
        .slice(0, topN)
        .map((c) => c.item);
    const bases: Item[][] = [
      ...take('dress').map((dress) => [dress]),
      ...take('top').flatMap((top) => take('bottom').map((bottom) => [top, bottom])),
    ];
    const outerOptions: (Item | null)[] =
      outerwear === 'required'
        ? take('outerwear')
        : outerwear === 'forbidden'
          ? [null]
          : [null, ...take('outerwear')];

    const cores: SuggestedOutfit[] = [];
    for (const base of bases) {
      for (const shoes of take('shoes')) {
        for (const jacket of outerOptions) {
          const items = jacket ? [...base, jacket, shoes] : [...base, shoes];
          if (!isFormalityConsistent(items)) continue;
          const colors = assessColors(items.map((item) => item.color));
          if (!colors.valid) continue;
          const breakdown = scoreOf(items, colors.incompatiblePairs);
          cores.push({
            items: items.sort(byCategoryOrder),
            key: outfitKey(items),
            score: totalOf(breakdown),
            breakdown,
          });
        }
      }
    }
    return cores;
  };

  let cores = buildCores(pruneTopN);
  const pruned = CATEGORIES.some((category) => slot(category).length > pruneTopN);
  if (cores.length === 0 && pruned) cores = buildCores(Math.max(pruneTopN, FALLBACK_PRUNE_TOP_N));
  if (cores.length === 0) {
    return noValid(
      null,
      'no_compatible_combination',
      'None of your items go together for these conditions.',
    );
  }
  cores.sort((a, b) => b.score - a.score || (a.key < b.key ? -1 : 1));

  // Attach up to two accessories to the best outfits, without adding a clash or a formality gap.
  const accessories = slot('accessory').slice(0, pruneTopN);
  const accessoryTypeOf = input.accessoryTypeOf ?? ((item: Item) => item.id);
  const withAccessories = (core: SuggestedOutfit): SuggestedOutfit => {
    const chosen: Item[] = [];
    const types = new Set<string>();
    let pairs = -core.breakdown.color;
    for (const { item } of accessories) {
      if (chosen.length >= MAX_ACCESSORIES) break;
      const type = accessoryTypeOf(item);
      if (types.has(type)) continue;
      const trial = [...core.items, ...chosen, item];
      if (!isFormalityConsistent(trial)) continue;
      const colors = assessColors(trial.map((entry) => entry.color));
      if (!colors.valid || colors.incompatiblePairs > pairs) continue;
      pairs = colors.incompatiblePairs;
      chosen.push(item);
      types.add(type);
    }
    if (chosen.length === 0) return core;
    const items = [...core.items, ...chosen].sort(byCategoryOrder);
    return { ...core, items, key: outfitKey(items) };
  };

  const rejected = input.rejected ?? new Set<string>();
  const outfits: SuggestedOutfit[] = [];
  for (const core of cores) {
    if (outfits.length >= limit) break;
    const outfit = withAccessories(core);
    if (!rejected.has(outfit.key)) outfits.push(outfit);
  }
  if (outfits.length === 0) {
    return noValid(null, 'all_rejected', 'You have seen every outfit that fits right now.');
  }
  return { kind: 'ok', outfits, weatherUsed: weather !== null };
}
