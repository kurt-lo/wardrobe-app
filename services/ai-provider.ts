import type { RankingRequest } from '@/domain/ai-ranking';

/** What every call needs. The key is read from secure storage for each call and never kept. */
export interface AiCallOptions {
  apiKey: string;
  /** Aborted when the caller gives up, so a slow provider stops waiting on the network. */
  signal: AbortSignal;
}

/** A photo as the provider receives it. Sent only when the user taps Analyze photo. */
export interface PhotoPayload {
  mimeType: 'image/jpeg';
  base64: string;
}

export type AiFailureKind = 'rate_limited' | 'unavailable';

/** Thrown by a provider. The message must never contain the key or the request. */
export class AiProviderError extends Error {
  constructor(
    readonly kind: AiFailureKind,
    message: string,
  ) {
    super(message);
    this.name = 'AiProviderError';
  }
}

/**
 * The one way the app reaches an AI. A provider is replaced by implementing this interface and
 * nothing else changes. Both methods return the model's parsed answer as `unknown`: the answer is
 * untrusted, so `domain/` validates it before anything uses it.
 */
export interface AiProvider {
  /** Ranks and explains the candidates. Must not be asked about anything outside the request. */
  rankOutfits(request: RankingRequest, options: AiCallOptions): Promise<unknown>;
  /** Describes the clothing item in the photo. */
  analyzePhoto(image: PhotoPayload, options: AiCallOptions): Promise<unknown>;
}
