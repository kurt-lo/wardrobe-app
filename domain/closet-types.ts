export const CATEGORIES = ['top', 'bottom', 'dress', 'outerwear', 'shoes', 'accessory'] as const;
export type Category = (typeof CATEGORIES)[number];

export const ITEM_STATUSES = ['active', 'in_laundry', 'damaged', 'retired'] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

/** Ordered from least to most formal. */
export const FORMALITIES = ['workout', 'casual', 'smart_casual', 'formal'] as const;
export type Formality = (typeof FORMALITIES)[number];

/** Fixed set read by the weather rules; separate from free-form tags. */
export const WEATHER_TAGS = ['waterproof', 'suede', 'warm'] as const;
export type WeatherTag = (typeof WEATHER_TAGS)[number];

export const RATING_VALUES = ['liked', 'disliked', 'worn'] as const;
export type RatingValue = (typeof RATING_VALUES)[number];

export interface Item {
  id: string;
  userId: string;
  name: string;
  category: Category;
  color: string;
  seasons: Season[];
  tags: string[];
  weatherTags: WeatherTag[];
  brand: string | null;
  size: string | null;
  formality: Formality | null;
  status: ItemStatus;
  notes: string | null;
  photoPath: string | null;
  thumbnailPath: string | null;
  lastWornOn: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OutfitItem {
  /** Null once the original item has been deleted; the snapshot fields still display. */
  itemId: string | null;
  name: string;
  category: Category;
  color: string;
}

export interface Outfit {
  id: string;
  userId: string;
  occasion: string | null;
  isFavorite: boolean;
  createdAt: string;
  items: OutfitItem[];
}

export interface RatingContext {
  temperatureC: number | null;
  rainProbability: number | null;
  occasion: string | null;
}

export interface Rating {
  id: string;
  userId: string;
  outfitId: string | null;
  value: RatingValue;
  itemIds: string[];
  context: RatingContext;
  /** Local calendar date, YYYY-MM-DD. */
  ratedOn: string;
  createdAt: string;
}

/** Quick picks for the color field. The field itself accepts any text. */
export const COMMON_COLORS = [
  'black',
  'white',
  'gray',
  'beige',
  'navy',
  'brown',
  'red',
  'blue',
  'green',
  'yellow',
  'orange',
  'pink',
  'purple',
] as const;
