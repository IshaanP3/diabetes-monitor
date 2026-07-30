import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { formatRecordValue, recordTypeLabels } from '@/domain/format';
import type { HealthRecord } from '@/domain/models';

function escapeCsv(value: string | number | undefined): string {
  const text = value == null ? '' : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export function recordsToCsv(records: HealthRecord[]): string {
  const header = [
    'record_type',
    'event_utc_iso',
    'event_local',
    'timezone',
    'value',
    'unit',
    'details',
    'notes',
    'source',
    'estimated',
    'evidence_photo_attached',
  ];
  const rows = records.map((record) => {
    let value: number | undefined;
    let unit: string | undefined;
    let details = '';
    if (record.type === 'glucose' || record.type === 'weight') {
      value = record.value;
      unit = record.unit;
      details = record.type === 'glucose' ? (record.context ?? '') : '';
    } else if (record.type === 'insulin') {
      value = record.doseUnits;
      unit = 'units';
      details = [record.insulinName, record.category].filter(Boolean).join(' · ');
    } else {
      value = record.nutrition.carbohydratesGrams;
      unit = 'g estimated carbohydrates';
      details = `${record.title}; estimated sugar ${record.nutrition.sugarGrams.toFixed(1)} g`;
    }

    return [
      recordTypeLabels[record.type],
      new Date(record.eventAt).toISOString(),
      new Date(record.eventAt).toLocaleString('en-ID'),
      record.timezone,
      value,
      unit,
      details,
      record.notes,
      record.source,
      record.type === 'meal' ? 'yes' : 'no',
      record.evidencePhotoUri ? 'yes' : 'no',
    ]
      .map(escapeCsv)
      .join(',');
  });
  return `\uFEFF${header.map(escapeCsv).join(',')}\r\n${rows.join('\r\n')}`;
}

export function summarizeExport(records: HealthRecord[]): string {
  if (!records.length) return 'No records match this export selection.';
  const counts = records.reduce<Record<string, number>>((result, record) => {
    result[record.type] = (result[record.type] ?? 0) + 1;
    return result;
  }, {});
  const categorySummary = Object.entries(counts)
    .map(
      ([type, count]) => `${count} ${recordTypeLabels[type as HealthRecord['type']].toLowerCase()}`,
    )
    .join(', ');
  return `${records.length} records: ${categorySummary}. First item: ${formatRecordValue(records[0])}.`;
}

export async function shareRecordsCsv(records: HealthRecord[]): Promise<void> {
  const file = new File(Paths.cache, `diabetes-records-${Date.now()}.csv`);
  file.create({ overwrite: true });
  file.write(recordsToCsv(records));
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('The share sheet is not available on this device.');
  }
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle: 'Share diabetes tracking records',
    UTI: 'public.comma-separated-values-text',
  });
}
