import {
  celsiusToFahrenheit,
  fahrenheitToCelsius,
  fromStoredCelsius,
  toStoredCelsius,
  validateThresholds,
} from '@/domain/threshold-settings';

describe('Configurable temperature thresholds (validation)', () => {
  it('accepts a cold threshold below the hot threshold', () => {
    expect(validateThresholds(15, 28)).toEqual({
      valid: true,
      thresholds: { coldMaxC: 15, hotMinC: 28 },
    });
  });

  it.each([
    ['equal', 20, 20],
    ['above', 26, 25],
  ])(
    'Invalid thresholds: a cold threshold %s the hot threshold is rejected with an explanation',
    (_, cold, hot) => {
      const result = validateThresholds(cold, hot);
      expect(result).toEqual({
        valid: false,
        reason: 'The cold threshold must be lower than the hot threshold.',
      });
    },
  );

  it('rejects numbers that are not numbers', () => {
    expect(validateThresholds(Number.NaN, 25).valid).toBe(false);
    expect(validateThresholds(10, Number.POSITIVE_INFINITY).valid).toBe(false);
  });
});

describe('temperature units', () => {
  it('converts between °C and °F', () => {
    expect(celsiusToFahrenheit(10)).toBe(50);
    expect(celsiusToFahrenheit(25)).toBe(77);
    expect(fahrenheitToCelsius(50)).toBe(10);
    expect(fahrenheitToCelsius(77)).toBe(25);
  });

  it('shows the device unit but always stores °C', () => {
    expect(toStoredCelsius(59, 'fahrenheit')).toBe(15);
    expect(toStoredCelsius(15, 'celsius')).toBe(15);
    expect(fromStoredCelsius(15, 'fahrenheit')).toBe(59);
    expect(fromStoredCelsius(15, 'celsius')).toBe(15);
  });
});
