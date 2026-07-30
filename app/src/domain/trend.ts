export const TREND_RELATIVE_CHANGE_TOLERANCE = 0.02;

export type TrendClassification = 'increasing' | 'decreasing' | 'stable' | 'insufficient';

export interface TrendObservation {
  timestamp: number;
  value: number;
}

export interface TrendResult {
  classification: TrendClassification;
  slopePerHour: number | null;
  readingCount: number;
  startAt: number | null;
  endAt: number | null;
  description: string;
}

export function calculateTrend(input: TrendObservation[]): TrendResult {
  const readings = input
    .filter((item) => Number.isFinite(item.timestamp) && Number.isFinite(item.value))
    .sort((a, b) => a.timestamp - b.timestamp);

  const base = {
    readingCount: readings.length,
    startAt: readings[0]?.timestamp ?? null,
    endAt: readings.at(-1)?.timestamp ?? null,
  };

  if (readings.length < 2 || base.startAt === base.endAt) {
    return {
      ...base,
      classification: 'insufficient',
      slopePerHour: null,
      description: 'Not enough readings are available to calculate a trend.',
    };
  }

  const origin = readings[0].timestamp;
  const points = readings.map((item) => ({
    x: (item.timestamp - origin) / 3_600_000,
    y: item.value,
  }));
  const meanX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const meanY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  const numerator = points.reduce((sum, point) => sum + (point.x - meanX) * (point.y - meanY), 0);
  const denominator = points.reduce((sum, point) => sum + (point.x - meanX) ** 2, 0);

  if (denominator === 0) {
    return {
      ...base,
      classification: 'insufficient',
      slopePerHour: null,
      description: 'Not enough distinct times are available to calculate a trend.',
    };
  }

  const slopePerHour = numerator / denominator;
  const observedHours = points.at(-1)!.x - points[0].x;
  const relativeChange = Math.abs(slopePerHour * observedHours) / Math.max(Math.abs(meanY), 1e-9);
  const classification: TrendClassification =
    relativeChange <= TREND_RELATIVE_CHANGE_TOLERANCE
      ? 'stable'
      : slopePerHour > 0
        ? 'increasing'
        : 'decreasing';

  const descriptions: Record<Exclude<TrendClassification, 'insufficient'>, string> = {
    increasing: 'Your readings generally increased during this selected period.',
    decreasing: 'Your readings generally decreased during this selected period.',
    stable: 'There was little overall change during this selected period.',
  };

  return { ...base, classification, slopePerHour, description: descriptions[classification] };
}
