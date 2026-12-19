import {
  CATEGORIES,
  SEASONS,
  WEATHER_TAGS,
  type Category,
  type Season,
  type WeatherTag,
} from './closet-types';
import { parseTags, type ItemFormValues } from './item-form';

const MAX_TEXT_LENGTH = 40;
const MAX_TAGS = 8;

/** What photo analysis may suggest. Every field is optional and the user can change all of them. */
export interface ItemSuggestion {
  category: Category | null;
  color: string | null;
  seasons: Season[];
  tags: string[];
  weatherTags: WeatherTag[];
}

const asText = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const text = value.trim().slice(0, MAX_TEXT_LENGTH).trim();
  return text === '' ? null : text;
};

const texts = (value: unknown): string[] =>
  Array.isArray(value) ? (value as unknown[]).flatMap((entry) => asText(entry) ?? []) : [];

const inSet = <T extends string>(values: readonly T[], candidates: string[]): T[] => [
  ...new Set(
    candidates
      .map((text) => text.toLowerCase())
      .filter((text): text is T => (values as readonly string[]).includes(text)),
  ),
];

/**
 * Reads an AI answer about a photo into suggestions, trusting nothing in it. Category, season and
 * weather tags come only from the fixed sets. A weather-related word outside the three weather tags
 * (for example "water-resistant") is offered as a free-form tag and never sets a weather tag.
 * Returns null when nothing usable came back.
 */
export function sanitizeAnalysis(answer: unknown): ItemSuggestion | null {
  if (typeof answer !== 'object' || answer === null || Array.isArray(answer)) return null;
  const raw = answer as Record<string, unknown>;

  const category = inSet(CATEGORIES, [asText(raw.category) ?? ''])[0] ?? null;
  const color = asText(raw.color)?.toLowerCase() ?? null;
  const seasons = inSet(SEASONS, texts(raw.seasons));

  const claimed = texts(raw.weatherTags);
  const weatherTags = inSet(WEATHER_TAGS, claimed);
  const otherWeatherWords = claimed.filter(
    (word) => !(WEATHER_TAGS as readonly string[]).includes(word.toLowerCase()),
  );

  const seen = new Set<string>();
  const tags = [...texts(raw.tags), ...otherWeatherWords]
    .filter((tag) => {
      const key = tag.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_TAGS);

  const nothingUsable =
    category === null &&
    color === null &&
    seasons.length === 0 &&
    tags.length === 0 &&
    weatherTags.length === 0;
  return nothingUsable ? null : { category, color, seasons, tags, weatherTags };
}

/** Prefills the form from a suggestion. Fields the analysis could not fill are left as they are. */
export function applySuggestionToForm(
  values: ItemFormValues,
  suggestion: ItemSuggestion,
): ItemFormValues {
  return {
    ...values,
    category: suggestion.category ?? values.category,
    color: suggestion.color ?? values.color,
    seasons: suggestion.seasons.length > 0 ? suggestion.seasons : values.seasons,
    tagsText: parseTags([values.tagsText, ...suggestion.tags].join(',')).join(', '),
    weatherTags: [...new Set([...values.weatherTags, ...suggestion.weatherTags])],
  };
}
