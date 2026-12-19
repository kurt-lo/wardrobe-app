import type { Formality, Item, Category, Season, WeatherTag } from './closet-types';
import type { Occasion } from './formality';
import type { SuggestedOutfit } from './outfit-engine';
import type { Weather } from './weather-rules';

/** The AI only ever sees the best few candidates, which keeps requests small and cheap. */
export const MAX_AI_CANDIDATES = 5;
/** AI explanations are untrusted text shown to the user, so they are kept short. */
export const MAX_REASON_LENGTH = 200;

export interface RankingContext {
  weather: Weather | null;
  occasion: Occasion | null;
}

/** An item as the AI sees it: attributes only, and an opaque reference valid for one request. */
export interface ItemMetadata {
  ref: string;
  category: Category;
  color: string;
  seasons: Season[];
  tags: string[];
  weatherTags: WeatherTag[];
  formality: Formality | null;
}

export interface CandidateMetadata {
  /** An opaque label such as "2", valid for this request only. */
  outfit: string;
  items: ItemMetadata[];
}

/**
 * Everything a ranking request carries. By construction there are no names, brands, notes, photos,
 * item ids or user identifiers in it.
 */
export interface RankingRequest {
  candidates: CandidateMetadata[];
  context: RankingContext;
  profileSummary: string;
}

function describeItem(item: Item, ref: string): ItemMetadata {
  return {
    ref,
    category: item.category,
    color: item.color,
    seasons: [...item.seasons],
    tags: [...item.tags],
    weatherTags: [...item.weatherTags],
    formality: item.formality,
  };
}

/**
 * Turns the rule engine's best candidates into a metadata-only request. `sent` is the list of
 * outfits that were described, in order: the AI answers in terms of their positions.
 */
export function buildRankingRequest(
  outfits: readonly SuggestedOutfit[],
  context: RankingContext,
  profileSummary: string,
): { request: RankingRequest; sent: SuggestedOutfit[] } {
  const sent = outfits.slice(0, MAX_AI_CANDIDATES);
  return {
    sent,
    request: {
      candidates: sent.map((outfit, index) => ({
        outfit: String(index + 1),
        items: outfit.items.map((item, position) =>
          describeItem(item, `${index + 1}.${position + 1}`),
        ),
      })),
      context: { weather: context.weather, occasion: context.occasion },
      profileSummary,
    },
  };
}

export type RankingResult =
  { ok: true; outfits: SuggestedOutfit[]; reasons: Record<string, string> } | { ok: false };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function cleanReason(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim().slice(0, MAX_REASON_LENGTH).trim();
  return text === '' ? null : text;
}

/**
 * Applies an AI answer to the candidates that were sent. The AI can only reorder and explain: an
 * answer that names an outfit or an item that was not sent, repeats an outfit or is not in the
 * expected shape is discarded whole, so the caller keeps the rule engine's order. Outfits the AI
 * left out follow the ranked ones in their original order.
 */
export function applyRanking(sent: readonly SuggestedOutfit[], answer: unknown): RankingResult {
  if (!isRecord(answer) || !Array.isArray(answer.ranking) || answer.ranking.length === 0) {
    return { ok: false };
  }

  const ranked: SuggestedOutfit[] = [];
  const reasons: Record<string, string> = {};
  const used = new Set<number>();

  for (const entry of answer.ranking as unknown[]) {
    if (!isRecord(entry) || typeof entry.outfit !== 'string') return { ok: false };
    const index = Number(entry.outfit) - 1;
    if (!/^\d+$/.test(entry.outfit) || index < 0 || index >= sent.length || used.has(index)) {
      return { ok: false };
    }

    if (entry.items !== undefined) {
      if (!Array.isArray(entry.items)) return { ok: false };
      const allowed = new Set(
        sent[index].items.map((_, position) => `${index + 1}.${position + 1}`),
      );
      if (!(entry.items as unknown[]).every((ref) => typeof ref === 'string' && allowed.has(ref))) {
        return { ok: false };
      }
    }

    used.add(index);
    ranked.push(sent[index]);
    const reason = cleanReason(entry.reason);
    if (reason !== null) reasons[sent[index].key] = reason;
  }

  const rest = sent.filter((_, index) => !used.has(index));
  return { ok: true, outfits: [...ranked, ...rest], reasons };
}
