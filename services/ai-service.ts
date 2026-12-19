import { applyRanking, buildRankingRequest, type RankingContext } from '@/domain/ai-ranking';
import { toLocalDateString } from '@/domain/dates';
import type { SuggestedOutfit } from '@/domain/outfit-engine';
import { sanitizeAnalysis, type ItemSuggestion } from '@/domain/photo-analysis';

import { AiProviderError, type AiCallOptions, type AiProvider } from './ai-provider';

/** Longest the suggestion path waits for the AI before keeping the rule engine result. */
export const AI_RANKING_TIMEOUT_MS = 5000;
/** Photos are larger to send and the user is waiting on a button they pressed themselves. */
export const AI_PHOTO_TIMEOUT_MS = 20000;

/** Where the user's key lives. Implemented with the platform's secure storage. */
export interface AiKeyStore {
  get(): Promise<string | null>;
  set(key: string): Promise<void>;
  remove(): Promise<void>;
}

/** Counts calls per local day. Implemented on SQLite in `data/`. */
export interface AiUsageStore {
  /** True and counted, or false (nothing counted) when the cap was already reached that day. */
  tryConsume(day: string, cap: number): Promise<boolean>;
}

/** Reads a stored photo for sending. */
export interface PhotoReader {
  readBase64(path: string): Promise<string>;
}

export type SkipReason = 'no_key' | 'cap_reached';
export type FailReason = 'timeout' | 'rate_limited' | 'error' | 'invalid_answer';

export type RankOutcome =
  | { status: 'ranked'; outfits: SuggestedOutfit[]; reasons: Record<string, string> }
  | { status: 'skipped'; reason: SkipReason | 'nothing_to_rank' }
  | { status: 'failed'; reason: FailReason };

export type AnalyzeOutcome =
  | { status: 'ok'; suggestion: ItemSuggestion }
  | { status: 'skipped'; reason: SkipReason }
  | { status: 'failed'; reason: FailReason };

export interface AiService {
  /** True when a key is stored. AI features are off without one. */
  isEnabled(): Promise<boolean>;
  /** Asks the AI to rank the candidates. Never throws: a failure is an outcome. */
  rank(
    outfits: readonly SuggestedOutfit[],
    context: RankingContext,
    profileSummary: string,
  ): Promise<RankOutcome>;
  /** Sends the photo at `photoPath` to the AI. Call only after the user asked for it. */
  analyzePhoto(photoPath: string): Promise<AnalyzeOutcome>;
}

export interface AiServiceDeps {
  provider: AiProvider;
  keys: AiKeyStore;
  usage: AiUsageStore;
  photos: PhotoReader;
  /** The user's daily cap. */
  getDailyCap: () => Promise<number>;
  /** Injected so tests control the date. */
  now: () => Date;
  rankingTimeoutMs?: number;
  photoTimeoutMs?: number;
}

class AiTimeoutError extends Error {}

/** Races `run` against a timer. On timeout the signal is aborted and the late answer is ignored. */
async function withTimeout<T>(
  run: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new AiTimeoutError());
    }, timeoutMs);
  });
  try {
    return await Promise.race([run(controller.signal), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function failureReason(error: unknown): FailReason {
  if (error instanceof AiTimeoutError) return 'timeout';
  if (error instanceof AiProviderError && error.kind === 'rate_limited') return 'rate_limited';
  return 'error';
}

export function createAiService(deps: AiServiceDeps): AiService {
  const rankingTimeoutMs = deps.rankingTimeoutMs ?? AI_RANKING_TIMEOUT_MS;
  const photoTimeoutMs = deps.photoTimeoutMs ?? AI_PHOTO_TIMEOUT_MS;

  /**
   * The gate every AI call passes: a key must exist (otherwise no request is made) and the day's
   * cap must have room. The key is read here, used for this call and not kept.
   */
  async function admit(): Promise<
    { ok: true; apiKey: string } | { ok: false; reason: SkipReason }
  > {
    const apiKey = await deps.keys.get();
    if (apiKey === null) return { ok: false, reason: 'no_key' };
    const day = toLocalDateString(deps.now());
    if (!(await deps.usage.tryConsume(day, await deps.getDailyCap()))) {
      return { ok: false, reason: 'cap_reached' };
    }
    return { ok: true, apiKey };
  }

  const options = (apiKey: string, signal: AbortSignal): AiCallOptions => ({ apiKey, signal });

  return {
    async isEnabled() {
      return (await deps.keys.get()) !== null;
    },

    async rank(outfits, context, profileSummary) {
      // With fewer than two candidates there is nothing to reorder, so no call is spent.
      if (outfits.length < 2) return { status: 'skipped', reason: 'nothing_to_rank' };
      const gate = await admit();
      if (!gate.ok) return { status: 'skipped', reason: gate.reason };

      const { request, sent } = buildRankingRequest(outfits, context, profileSummary);
      let answer: unknown;
      try {
        answer = await withTimeout(
          (signal) => deps.provider.rankOutfits(request, options(gate.apiKey, signal)),
          rankingTimeoutMs,
        );
      } catch (error) {
        return { status: 'failed', reason: failureReason(error) };
      }

      const result = applyRanking(sent, answer);
      if (!result.ok) return { status: 'failed', reason: 'invalid_answer' };
      // Outfits beyond the ones sent keep their rule order after the ranked ones.
      return {
        status: 'ranked',
        outfits: [...result.outfits, ...outfits.slice(sent.length)],
        reasons: result.reasons,
      };
    },

    async analyzePhoto(photoPath) {
      if ((await deps.keys.get()) === null) return { status: 'skipped', reason: 'no_key' };
      let base64: string;
      try {
        base64 = await deps.photos.readBase64(photoPath);
      } catch {
        return { status: 'failed', reason: 'error' };
      }
      const gate = await admit();
      if (!gate.ok) return { status: 'skipped', reason: gate.reason };

      let answer: unknown;
      try {
        answer = await withTimeout(
          (signal) =>
            deps.provider.analyzePhoto(
              { mimeType: 'image/jpeg', base64 },
              options(gate.apiKey, signal),
            ),
          photoTimeoutMs,
        );
      } catch (error) {
        return { status: 'failed', reason: failureReason(error) };
      }
      const suggestion = sanitizeAnalysis(answer);
      return suggestion
        ? { status: 'ok', suggestion }
        : { status: 'failed', reason: 'invalid_answer' };
    },
  };
}
