import type { Item, Rating, RatingValue } from './closet-types';
import { normalizeColor } from './color-rules';
import { daysBetween, toLocalDateString } from './dates';
import { formalityLevel } from './formality';

/** A rating counts half as much for every this many days that pass. */
export const HALF_LIFE_DAYS = 60;

/** Liked and worn raise a preference, disliked lowers it (more strongly). */
export const RATING_SIGNAL: Record<RatingValue, number> = { liked: 1, worn: 1, disliked: -1.5 };

/** Attribute key to score. Keys look like `color:red`, so one map holds every kind. */
export type PreferenceProfile = Readonly<Record<string, number>>;

/** No ratings: every score is zero, so scoring is unaffected. */
export const NEUTRAL_PROFILE: PreferenceProfile = {};

export type AttributeKind = 'item' | 'color' | 'category' | 'tag' | 'formality' | 'pair';

/**
 * How much each kind of attribute counts toward an outfit's preference score. An exact item and a
 * color pairing say more about taste than a broad category.
 */
export const KIND_WEIGHT: Record<AttributeKind, number> = {
  item: 1,
  color: 1,
  pair: 1,
  category: 0.5,
  tag: 0.5,
  formality: 0.5,
};

const key = (kind: AttributeKind, value: string) => `${kind}:${value}`;

function itemKeys(item: Item): string[] {
  return [
    key('item', item.id),
    key('color', normalizeColor(item.color)),
    key('category', item.category),
    key('formality', String(formalityLevel(item.formality))),
    ...item.tags.map((tag) => key('tag', tag.trim().toLowerCase())),
  ];
}

/** Every attribute an outfit has: its items' attributes and each pair of distinct colors. */
export function outfitAttributeKeys(items: readonly Item[]): string[] {
  const keys = new Set<string>();
  for (const item of items) for (const attribute of itemKeys(item)) keys.add(attribute);

  const colors = [...new Set(items.map((item) => normalizeColor(item.color)))].sort();
  for (let i = 0; i < colors.length; i++) {
    for (let j = i + 1; j < colors.length; j++) keys.add(key('pair', `${colors[i]}+${colors[j]}`));
  }
  return [...keys];
}

/**
 * Builds the profile from ratings, computed on the device. Older ratings count for less. A rating
 * only contributes through items that still exist, since ratings store item ids alone.
 */
export function buildProfile(
  ratings: readonly Rating[],
  itemsById: ReadonlyMap<string, Item>,
  now: Date,
): PreferenceProfile {
  const today = toLocalDateString(now);
  const profile: Record<string, number> = {};

  for (const rating of ratings) {
    const items = rating.itemIds.flatMap((id) => itemsById.get(id) ?? []);
    if (items.length === 0) continue;
    const ageDays = Math.max(0, daysBetween(rating.ratedOn, today));
    const weight = RATING_SIGNAL[rating.value] * 0.5 ** (ageDays / HALF_LIFE_DAYS);
    for (const attribute of outfitAttributeKeys(items)) {
      profile[attribute] = (profile[attribute] ?? 0) + weight;
    }
  }
  return profile;
}

/** The profile's opinion of an outfit: the weighted sum of its attributes' scores. */
export function scoreOutfit(profile: PreferenceProfile, items: readonly Item[]): number {
  let total = 0;
  for (const attribute of outfitAttributeKeys(items)) {
    const score = profile[attribute];
    if (score !== undefined) total += score * KIND_WEIGHT[attribute.split(':')[0] as AttributeKind];
  }
  return total;
}

// ---------------------------------------------------------------------------------------------
// Summary for the AI
// ---------------------------------------------------------------------------------------------

/** Attributes weaker than this are noise and are left out of the summary. */
export const SUMMARY_MIN_SCORE = 0.25;
export const SUMMARY_TOP_PER_GROUP = 3;

export interface PreferenceGroups {
  colors: string[];
  categories: string[];
  tags: string[];
  formality: string[];
}

/** Attribute-level only: never item names, notes, brands, photos or item ids. */
export interface ProfileSummary {
  liked: PreferenceGroups;
  disliked: PreferenceGroups;
}

const FORMALITY_NAMES = ['workout', 'casual', 'smart casual', 'formal'];
const GROUPS = {
  color: 'colors',
  category: 'categories',
  tag: 'tags',
  formality: 'formality',
} as const;

function topValues(
  profile: PreferenceProfile,
  kind: keyof typeof GROUPS,
  direction: 1 | -1,
  limit: number,
): string[] {
  return Object.entries(profile)
    .filter(
      ([attribute, score]) =>
        attribute.startsWith(`${kind}:`) && score * direction >= SUMMARY_MIN_SCORE,
    )
    .sort(([keyA, a], [keyB, b]) => (b - a) * direction || (keyA < keyB ? -1 : 1))
    .slice(0, limit)
    .map(([attribute]) => attribute.slice(kind.length + 1))
    .map((value) => (kind === 'formality' ? FORMALITY_NAMES[Number(value)] : value));
}

function groupsFor(profile: PreferenceProfile, direction: 1 | -1, limit: number): PreferenceGroups {
  return {
    colors: topValues(profile, 'color', direction, limit),
    categories: topValues(profile, 'category', direction, limit),
    tags: topValues(profile, 'tag', direction, limit),
    formality: topValues(profile, 'formality', direction, limit),
  };
}

export function summarizeProfile(
  profile: PreferenceProfile,
  limit: number = SUMMARY_TOP_PER_GROUP,
): ProfileSummary {
  return { liked: groupsFor(profile, 1, limit), disliked: groupsFor(profile, -1, limit) };
}

function describe(groups: PreferenceGroups): string[] {
  return (Object.keys(GROUPS) as (keyof typeof GROUPS)[])
    .map((kind) => [GROUPS[kind], groups[GROUPS[kind]]] as const)
    .filter(([, values]) => values.length > 0)
    .map(([name, values]) => `${name}: ${values.join(', ')}`);
}

/** One short paragraph for the AI request. */
export function profileSummaryText(summary: ProfileSummary): string {
  const liked = describe(summary.liked);
  const disliked = describe(summary.disliked);
  if (liked.length === 0 && disliked.length === 0) return 'No preferences yet.';
  const parts: string[] = [];
  if (liked.length > 0) parts.push(`Likes ${liked.join('; ')}.`);
  if (disliked.length > 0) parts.push(`Dislikes ${disliked.join('; ')}.`);
  return parts.join(' ');
}
