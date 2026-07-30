import {
  calculateTrend,
  TREND_RELATIVE_CHANGE_TOLERANCE,
  type TrendObservation,
} from '@/domain/trend';

const hour = 3_600_000;
const insufficientCases: [TrendObservation[]][] = [[[]], [[{ timestamp: 0, value: 100 }]]];

describe('calculateTrend', () => {
  it.each(insufficientCases)('requires two readings', (readings) => {
    expect(calculateTrend(readings).classification).toBe('insufficient');
  });

  it('calculates a two-reading increase', () => {
    expect(
      calculateTrend([
        { timestamp: 0, value: 100 },
        { timestamp: hour, value: 120 },
      ]).classification,
    ).toBe('increasing');
  });

  it('treats identical readings as little overall change', () => {
    expect(
      calculateTrend([
        { timestamp: 0, value: 100 },
        { timestamp: hour, value: 100 },
      ]).classification,
    ).toBe('stable');
  });

  it('calculates decreasing values', () => {
    expect(
      calculateTrend([
        { timestamp: 0, value: 140 },
        { timestamp: hour * 3, value: 100 },
      ]).classification,
    ).toBe('decreasing');
  });

  it('sorts out-of-order irregular timestamps', () => {
    const result = calculateTrend([
      { timestamp: hour * 9, value: 130 },
      { timestamp: 0, value: 100 },
      { timestamp: hour * 2, value: 110 },
    ]);
    expect(result.classification).toBe('increasing');
    expect(result.startAt).toBe(0);
    expect(result.endAt).toBe(hour * 9);
  });

  it('uses all observations sharing a timestamp when other times exist', () => {
    const result = calculateTrend([
      { timestamp: 0, value: 100 },
      { timestamp: 0, value: 102 },
      { timestamp: hour, value: 120 },
    ]);
    expect(result.readingCount).toBe(3);
    expect(result.classification).toBe('increasing');
  });

  it('rejects an all-identical-timestamp set', () => {
    expect(
      calculateTrend([
        { timestamp: 0, value: 100 },
        { timestamp: 0, value: 120 },
      ]).classification,
    ).toBe('insufficient');
  });

  it('applies the documented two percent stability tolerance', () => {
    expect(TREND_RELATIVE_CHANGE_TOLERANCE).toBe(0.02);
    expect(
      calculateTrend([
        { timestamp: 0, value: 100 },
        { timestamp: hour, value: 101 },
      ]).classification,
    ).toBe('stable');
  });
});
