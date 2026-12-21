import { RADIUS, SPACING } from '@/components/theme';

describe('Spacing and radius scale', () => {
  it('Consistent spacing: the scale only grows, so each step is visibly larger than the last', () => {
    const steps = [SPACING.xs, SPACING.sm, SPACING.md, SPACING.lg, SPACING.xl];
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(new Set(steps).size).toBe(steps.length);
  });

  it('uses whole numbers, so edges line up on every screen density', () => {
    for (const value of [...Object.values(SPACING), ...Object.values(RADIUS)]) {
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThan(0);
    }
  });

  it('keeps the card radius at least as large as the small one', () => {
    expect(RADIUS.md).toBeGreaterThanOrEqual(RADIUS.sm);
  });
});
