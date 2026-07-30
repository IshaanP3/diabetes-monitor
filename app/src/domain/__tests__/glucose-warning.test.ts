import { getLatestGlucoseWarning } from '@/domain/glucose-warning';
import type { GlucoseReading } from '@/domain/models';

function reading(value: number, unit: GlucoseReading['unit'], eventAt: number): GlucoseReading {
  return {
    id: String(eventAt),
    type: 'glucose',
    value,
    unit,
    eventAt,
    timezone: 'UTC',
    timezoneOffsetMinutes: 0,
    createdAt: eventAt,
    modifiedAt: eventAt,
    source: 'manual',
  };
}

describe('latest glucose warning', () => {
  it('warns for the latest low reading', () => {
    expect(
      getLatestGlucoseWarning([reading(200, 'mg/dL', 1), reading(69, 'mg/dL', 2)])?.level,
    ).toBe('low');
  });

  it('warns for a high mmol/L reading after conversion', () => {
    expect(getLatestGlucoseWarning([reading(10.1, 'mmol/L', 1)])?.level).toBe('high');
  });

  it('does not warn inside the inclusive general range', () => {
    expect(getLatestGlucoseWarning([reading(70, 'mg/dL', 1)])).toBeNull();
    expect(getLatestGlucoseWarning([reading(180, 'mg/dL', 2)])).toBeNull();
  });
});
