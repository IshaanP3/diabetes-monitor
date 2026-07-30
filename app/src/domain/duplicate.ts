import type { HealthRecord, NewHealthRecord } from '@/domain/models';

export const DUPLICATE_WINDOW_MS = 5 * 60 * 1000;

export function isLikelyDuplicate(candidate: NewHealthRecord, existing: HealthRecord): boolean {
  if (
    candidate.type !== existing.type ||
    Math.abs(candidate.eventAt - existing.eventAt) > DUPLICATE_WINDOW_MS
  ) {
    return false;
  }

  switch (candidate.type) {
    case 'glucose':
      return (
        existing.type === 'glucose' &&
        candidate.value === existing.value &&
        candidate.unit === existing.unit
      );
    case 'weight':
      return (
        existing.type === 'weight' &&
        candidate.value === existing.value &&
        candidate.unit === existing.unit
      );
    case 'insulin':
      return (
        existing.type === 'insulin' &&
        candidate.insulinName.trim().toLowerCase() === existing.insulinName.trim().toLowerCase() &&
        candidate.doseUnits === existing.doseUnits
      );
    case 'meal':
      return (
        existing.type === 'meal' &&
        candidate.title.trim().toLowerCase() === existing.title.trim().toLowerCase()
      );
  }
}
