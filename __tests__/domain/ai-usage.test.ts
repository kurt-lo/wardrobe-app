import {
  DEFAULT_DAILY_CAP,
  MAX_DAILY_CAP,
  MIN_DAILY_CAP,
  validateDailyCap,
} from '@/domain/ai-usage';

describe('Daily call cap (rules)', () => {
  it('defaults to 10 calls a day', () => {
    expect(DEFAULT_DAILY_CAP).toBe(10);
  });

  it('accepts a whole number within the allowed range, as a number or as typed text', () => {
    expect(validateDailyCap(5)).toEqual({ valid: true, cap: 5 });
    expect(validateDailyCap(' 25 ')).toEqual({ valid: true, cap: 25 });
    expect(validateDailyCap(MIN_DAILY_CAP)).toEqual({ valid: true, cap: MIN_DAILY_CAP });
    expect(validateDailyCap(MAX_DAILY_CAP)).toEqual({ valid: true, cap: MAX_DAILY_CAP });
  });

  it.each([[''], ['abc'], ['2.5'], [0], [-3], [MAX_DAILY_CAP + 1], [Number.NaN], ['1e3']])(
    'rejects %p with a message',
    (input) => {
      const result = validateDailyCap(input);
      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.message).toContain(String(MAX_DAILY_CAP));
    },
  );
});
