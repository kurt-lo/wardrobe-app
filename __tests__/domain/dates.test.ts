import { daysBetween, toLocalDateString } from '@/domain/dates';

describe('dates', () => {
  it('formats the local calendar date as YYYY-MM-DD with zero padding', () => {
    expect(toLocalDateString(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toLocalDateString(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });

  it('counts whole days between two dates, forward and backward', () => {
    expect(daysBetween('2026-06-14', '2026-06-15')).toBe(1);
    expect(daysBetween('2026-06-15', '2026-06-15')).toBe(0);
    expect(daysBetween('2026-06-15', '2026-06-14')).toBe(-1);
  });

  it('counts across month, year and leap-day boundaries', () => {
    expect(daysBetween('2026-01-31', '2026-02-01')).toBe(1);
    expect(daysBetween('2025-12-31', '2026-01-01')).toBe(1);
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2);
    expect(daysBetween('2026-01-01', '2027-01-01')).toBe(365);
  });
});
