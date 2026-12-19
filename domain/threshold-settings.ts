import { DEFAULT_THRESHOLDS, type WeatherThresholds } from './weather-rules';

export type TemperatureUnit = 'celsius' | 'fahrenheit';

export type ThresholdValidation =
  { valid: true; thresholds: WeatherThresholds } | { valid: false; reason: string };

/** The cold threshold must be a number lower than the hot threshold. Values are in °C. */
export function validateThresholds(coldMaxC: number, hotMinC: number): ThresholdValidation {
  if (!Number.isFinite(coldMaxC) || !Number.isFinite(hotMinC)) {
    return { valid: false, reason: 'Enter a temperature for both thresholds.' };
  }
  if (coldMaxC >= hotMinC) {
    return { valid: false, reason: 'The cold threshold must be lower than the hot threshold.' };
  }
  return { valid: true, thresholds: { coldMaxC, hotMinC } };
}

export { DEFAULT_THRESHOLDS };

const round1 = (value: number) => Math.round(value * 10) / 10;

export function celsiusToFahrenheit(celsius: number): number {
  return round1((celsius * 9) / 5 + 32);
}

export function fahrenheitToCelsius(fahrenheit: number): number {
  return round1(((fahrenheit - 32) * 5) / 9);
}

/** Settings show the device's unit but always store °C. */
export function toStoredCelsius(value: number, unit: TemperatureUnit): number {
  return unit === 'celsius' ? value : fahrenheitToCelsius(value);
}

export function fromStoredCelsius(celsius: number, unit: TemperatureUnit): number {
  return unit === 'celsius' ? celsius : celsiusToFahrenheit(celsius);
}
