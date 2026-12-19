export interface GeoPoint {
  latitude: number;
  longitude: number;
}

/** A place the user chose by searching, remembered so weather can be fetched for it. */
export interface City extends GeoPoint {
  name: string;
  region: string | null;
  country: string | null;
}

/** "Berlin, Germany": the name, then region and country, skipping a region that repeats the name. */
export function formatCity(city: City): string {
  const parts = [city.name];
  if (city.region !== null && city.region !== city.name) parts.push(city.region);
  if (city.country !== null) parts.push(city.country);
  return parts.join(', ');
}

/**
 * A cache key for a place. Coordinates are rounded to two decimals (about a kilometre), so small GPS
 * drift reuses the same cached weather and a real move does not.
 */
export function locationKey(point: GeoPoint): string {
  const round = (value: number) => {
    const text = value.toFixed(2);
    return text === '-0.00' ? '0.00' : text;
  };
  return `${round(point.latitude)},${round(point.longitude)}`;
}

const isFiniteIn = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

const isTextOrNull = (value: unknown): value is string | null =>
  value === null || typeof value === 'string';

/** Checks data read back from storage, which may be damaged or from another version. */
export function isCity(value: unknown): value is City {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.name === 'string' &&
    candidate.name !== '' &&
    isTextOrNull(candidate.region) &&
    isTextOrNull(candidate.country) &&
    isFiniteIn(candidate.latitude, -90, 90) &&
    isFiniteIn(candidate.longitude, -180, 180)
  );
}
