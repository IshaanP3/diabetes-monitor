import { getChartRange } from '@/domain/chart-period';

describe('chart periods', () => {
  const now = Date.UTC(2026, 6, 24, 12);

  it('includes every timestamp by default for all time', () => {
    const range = getChartRange('All time', now, now - 1, now);

    expect(Number.isFinite(range.startAt)).toBe(false);
    expect(Number.isFinite(range.endAt)).toBe(false);
    expect(-1_000_000_000_000 >= range.startAt).toBe(true);
    expect(9_000_000_000_000 <= range.endAt).toBe(true);
  });

  it('changes to the explicitly selected relative period', () => {
    expect(getChartRange('24 hours', now, 0, 0)).toEqual({
      startAt: now - 86_400_000,
      endAt: now,
    });
  });

  it('uses the user-selected custom dates', () => {
    expect(getChartRange('Custom', now, 100, 200)).toEqual({
      startAt: 100,
      endAt: 200,
    });
  });
});
