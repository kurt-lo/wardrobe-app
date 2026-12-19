import type { Item } from './closet-types';
import { daysBetween, toLocalDateString } from './dates';

export const DEFAULT_RECENT_WEAR_DAYS = 3;
export const MAX_RECENT_WEAR_DAYS = 30;

/** Whole days since the item was last worn, or null if it never was or the date is in the future. */
export function daysSinceWorn(item: Pick<Item, 'lastWornOn'>, now: Date): number | null {
  if (item.lastWornOn === null) return null;
  const days = daysBetween(item.lastWornOn, toLocalDateString(now));
  return days < 0 ? null : days;
}

/** Worn today or up to `windowDays` days ago. */
export function isRecentlyWorn(
  item: Pick<Item, 'lastWornOn'>,
  now: Date,
  windowDays: number,
): boolean {
  const days = daysSinceWorn(item, now);
  return days !== null && days <= windowDays;
}

/**
 * How much to hold an item back: larger the more recently it was worn (worn today is the most),
 * and zero outside the window.
 */
export function recentWearPenalty(
  item: Pick<Item, 'lastWornOn'>,
  now: Date,
  windowDays: number,
): number {
  const days = daysSinceWorn(item, now);
  return days === null || days > windowDays ? 0 : windowDays - days + 1;
}

export type RecentWearValidation =
  { valid: true; windowDays: number } | { valid: false; reason: string };

/** The window is a whole number of days, from 0 (only today) to 30. */
export function validateRecentWearDays(value: number): RecentWearValidation {
  if (!Number.isInteger(value) || value < 0 || value > MAX_RECENT_WEAR_DAYS) {
    return {
      valid: false,
      reason: `Enter a whole number of days from 0 to ${MAX_RECENT_WEAR_DAYS}.`,
    };
  }
  return { valid: true, windowDays: value };
}
