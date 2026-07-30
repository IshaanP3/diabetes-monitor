import { isLikelyDuplicate } from '@/domain/duplicate';
import type { GlucoseReading, NewHealthRecord } from '@/domain/models';

const existing: GlucoseReading = {
  id: 'g-1',
  type: 'glucose',
  value: 120,
  unit: 'mg/dL',
  eventAt: 1_000_000,
  timezone: 'Asia/Jakarta',
  timezoneOffsetMinutes: 420,
  createdAt: 1_000_000,
  modifiedAt: 1_000_000,
  source: 'manual',
};

describe('duplicate detection', () => {
  it('flags matching glucose readings within five minutes', () => {
    const { id: _id, createdAt: _created, modifiedAt: _modified, ...baseCandidate } = existing;
    const candidate: NewHealthRecord = {
      ...baseCandidate,
      eventAt: existing.eventAt + 299_000,
    };
    expect(isLikelyDuplicate(candidate, existing)).toBe(true);
  });

  it('does not flag a different value', () => {
    const { id: _id, createdAt: _created, modifiedAt: _modified, ...candidate } = existing;
    expect(isLikelyDuplicate({ ...candidate, value: 121 }, existing)).toBe(false);
  });
});
