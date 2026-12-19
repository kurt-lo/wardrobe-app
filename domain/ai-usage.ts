/** AI calls allowed per local day, counting ranking and photo analysis together. */
export const DEFAULT_DAILY_CAP = 10;
export const MIN_DAILY_CAP = 1;
export const MAX_DAILY_CAP = 100;

export type CapValidation = { valid: true; cap: number } | { valid: false; message: string };

/** Accepts a whole number from the allowed range, given as a number or as typed text. */
export function validateDailyCap(input: number | string): CapValidation {
  const text = typeof input === 'string' ? input.trim() : String(input);
  const cap = /^-?\d+$/.test(text) ? Number(text) : Number.NaN;
  if (Number.isInteger(cap) && cap >= MIN_DAILY_CAP && cap <= MAX_DAILY_CAP) {
    return { valid: true, cap };
  }
  return {
    valid: false,
    message: `Enter a whole number from ${MIN_DAILY_CAP} to ${MAX_DAILY_CAP}.`,
  };
}
