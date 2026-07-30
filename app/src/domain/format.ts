import type { HealthRecord, RecordType } from '@/domain/models';

export const APP_LOCALE = 'en-ID';

export function formatDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat(APP_LOCALE, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp));
}

export function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat(APP_LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(timestamp));
}

export function formatRecordValue(record: HealthRecord): string {
  switch (record.type) {
    case 'glucose':
    case 'weight':
      return `${record.value} ${record.unit}`;
    case 'insulin':
      return `${record.doseUnits} units · ${record.insulinName}`;
    case 'meal':
      return `${record.nutrition.carbohydratesGrams.toFixed(1)} g carbs · ${record.nutrition.sugarGrams.toFixed(1)} g sugar (estimate)`;
  }
}

export const recordTypeLabels: Record<RecordType, string> = {
  glucose: 'Blood glucose',
  weight: 'Weight',
  insulin: 'Insulin',
  meal: 'Meal or snack',
};
