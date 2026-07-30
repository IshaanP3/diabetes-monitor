export type ChartPeriod =
  'All time' | '24 hours' | '3 days' | '7 days' | '14 days' | '30 days' | 'Custom';

export const CHART_PERIODS: readonly ChartPeriod[] = [
  'All time',
  '24 hours',
  '3 days',
  '7 days',
  '14 days',
  '30 days',
  'Custom',
];

const PERIOD_DAYS: Record<Exclude<ChartPeriod, 'All time' | 'Custom'>, number> = {
  '24 hours': 1,
  '3 days': 3,
  '7 days': 7,
  '14 days': 14,
  '30 days': 30,
};

export function getChartRange(
  period: ChartPeriod,
  now: number,
  customStart: number,
  customEnd: number,
): { startAt: number; endAt: number } {
  if (period === 'All time') {
    return { startAt: Number.NEGATIVE_INFINITY, endAt: Number.POSITIVE_INFINITY };
  }
  if (period === 'Custom') {
    return { startAt: customStart, endAt: customEnd };
  }
  return {
    startAt: now - PERIOD_DAYS[period] * 86_400_000,
    endAt: now,
  };
}
