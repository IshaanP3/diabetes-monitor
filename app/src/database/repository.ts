import type { SQLiteDatabase, SQLiteRunResult } from 'expo-sqlite';

import { emitRecordChange } from '@/database/events';
import { isLikelyDuplicate } from '@/domain/duplicate';
import type {
  DuplicateCheckResult,
  GlucoseReading,
  HealthRecord,
  InsulinDose,
  MealComponent,
  MealEntry,
  NewHealthRecord,
  RecordBase,
  RecordQuery,
  RecordType,
  WeightReading,
} from '@/domain/models';

interface RecordRow {
  id: string;
  type: RecordType;
  event_at: number;
  timezone: string;
  timezone_offset_minutes: number;
  created_at: number;
  modified_at: number;
  notes: string | null;
  source: RecordBase['source'];
  evidence_photo_uri: string | null;
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function rowToBase(row: RecordRow): RecordBase {
  return {
    id: row.id,
    type: row.type,
    eventAt: row.event_at,
    timezone: row.timezone,
    timezoneOffsetMinutes: row.timezone_offset_minutes,
    createdAt: row.created_at,
    modifiedAt: row.modified_at,
    notes: row.notes ?? undefined,
    source: row.source,
    evidencePhotoUri: row.evidence_photo_uri ?? undefined,
  };
}

async function hydrateRecord(db: SQLiteDatabase, row: RecordRow): Promise<HealthRecord> {
  const base = rowToBase(row);
  if (row.type === 'glucose') {
    const detail = await db.getFirstAsync<{
      value: number;
      unit: GlucoseReading['unit'];
      context: GlucoseReading['context'] | null;
    }>('SELECT value, unit, context FROM glucose_readings WHERE record_id = ?', row.id);
    if (!detail) throw new Error('Glucose record details are missing.');
    return {
      ...base,
      type: 'glucose',
      value: detail.value,
      unit: detail.unit,
      context: detail.context ?? undefined,
    };
  }
  if (row.type === 'weight') {
    const detail = await db.getFirstAsync<{ value: number; unit: WeightReading['unit'] }>(
      'SELECT value, unit FROM weight_readings WHERE record_id = ?',
      row.id,
    );
    if (!detail) throw new Error('Weight record details are missing.');
    return { ...base, type: 'weight', value: detail.value, unit: detail.unit };
  }
  if (row.type === 'insulin') {
    const detail = await db.getFirstAsync<{
      insulin_name: string;
      dose_units: number;
      category: InsulinDose['category'] | null;
      related_meal_id: string | null;
    }>(
      'SELECT insulin_name, dose_units, category, related_meal_id FROM insulin_doses WHERE record_id = ?',
      row.id,
    );
    if (!detail) throw new Error('Insulin record details are missing.');
    return {
      ...base,
      type: 'insulin',
      insulinName: detail.insulin_name,
      doseUnits: detail.dose_units,
      category: detail.category ?? undefined,
      relatedMealId: detail.related_meal_id ?? undefined,
    };
  }

  const detail = await db.getFirstAsync<{
    title: string;
    confirmed_weight_grams: number | null;
    meal_photo_uri: string | null;
    scale_photo_uri: string | null;
    retain_photos: number;
    carbohydrates_grams: number;
    sugar_grams: number;
    confidence: MealEntry['nutrition']['confidence'];
    provider: string;
    source_name: string | null;
    source_url: string | null;
  }>('SELECT * FROM meal_entries WHERE record_id = ?', row.id);
  if (!detail) throw new Error('Meal record details are missing.');
  const componentRows = await db.getAllAsync<{
    id: string;
    meal_id: string;
    food_name: string;
    weight_grams: number;
    carbohydrates_grams: number;
    sugar_grams: number;
    confidence: MealComponent['confidence'];
    source: MealComponent['source'];
  }>('SELECT * FROM meal_components WHERE meal_id = ? ORDER BY rowid', row.id);
  return {
    ...base,
    type: 'meal',
    title: detail.title,
    confirmedWeightGrams: detail.confirmed_weight_grams ?? undefined,
    mealPhotoUri: detail.meal_photo_uri ?? undefined,
    scalePhotoUri: detail.scale_photo_uri ?? undefined,
    retainPhotos: detail.retain_photos === 1,
    components: componentRows.map((component) => ({
      id: component.id,
      mealId: component.meal_id,
      foodName: component.food_name,
      weightGrams: component.weight_grams,
      carbohydratesGrams: component.carbohydrates_grams,
      sugarGrams: component.sugar_grams,
      confidence: component.confidence,
      source: component.source,
    })),
    nutrition: {
      carbohydratesGrams: detail.carbohydrates_grams,
      sugarGrams: detail.sugar_grams,
      confidence: detail.confidence,
      provider: detail.provider,
      sourceName: detail.source_name ?? undefined,
      sourceUrl: detail.source_url ?? undefined,
      isEstimate: true,
    },
  };
}

async function insertDetails(
  db: Pick<SQLiteDatabase, 'runAsync'>,
  id: string,
  record: NewHealthRecord | HealthRecord,
): Promise<void> {
  if (record.type === 'glucose') {
    await db.runAsync(
      'INSERT INTO glucose_readings (record_id, value, unit, context) VALUES (?, ?, ?, ?)',
      id,
      record.value,
      record.unit,
      record.context ?? null,
    );
  } else if (record.type === 'weight') {
    await db.runAsync(
      'INSERT INTO weight_readings (record_id, value, unit) VALUES (?, ?, ?)',
      id,
      record.value,
      record.unit,
    );
  } else if (record.type === 'insulin') {
    await db.runAsync(
      'INSERT INTO insulin_doses (record_id, insulin_name, dose_units, category, related_meal_id) VALUES (?, ?, ?, ?, ?)',
      id,
      record.insulinName.trim(),
      record.doseUnits,
      record.category ?? null,
      record.relatedMealId ?? null,
    );
    await db.runAsync(
      'INSERT INTO insulin_names (name, last_used_at) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET last_used_at = excluded.last_used_at',
      record.insulinName.trim(),
      record.eventAt,
    );
  } else {
    await db.runAsync(
      `INSERT INTO meal_entries (
        record_id, title, confirmed_weight_grams, meal_photo_uri, scale_photo_uri, retain_photos,
        carbohydrates_grams, sugar_grams, confidence, provider, source_name, source_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      record.title.trim(),
      record.confirmedWeightGrams ?? null,
      record.mealPhotoUri ?? null,
      record.scalePhotoUri ?? null,
      record.retainPhotos ? 1 : 0,
      record.nutrition.carbohydratesGrams,
      record.nutrition.sugarGrams,
      record.nutrition.confidence,
      record.nutrition.provider,
      record.nutrition.sourceName ?? null,
      record.nutrition.sourceUrl ?? null,
    );
    for (const component of record.components) {
      await db.runAsync(
        `INSERT INTO meal_components (
          id, meal_id, food_name, weight_grams, carbohydrates_grams, sugar_grams, confidence, source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        component.id || createId('component'),
        id,
        component.foodName,
        component.weightGrams,
        component.carbohydratesGrams,
        component.sugarGrams,
        component.confidence,
        component.source,
      );
    }
  }
}

export async function queryRecords(
  db: SQLiteDatabase,
  query: RecordQuery = {},
): Promise<HealthRecord[]> {
  const clauses: string[] = [];
  const parameters: (string | number)[] = [];
  if (query.types?.length) {
    clauses.push(`type IN (${query.types.map(() => '?').join(',')})`);
    parameters.push(...query.types);
  }
  if (query.startAt != null) {
    clauses.push('event_at >= ?');
    parameters.push(query.startAt);
  }
  if (query.endAt != null) {
    clauses.push('event_at <= ?');
    parameters.push(query.endAt);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = await db.getAllAsync<RecordRow>(
    `SELECT * FROM records ${where} ORDER BY event_at DESC`,
    parameters,
  );
  return Promise.all(rows.map((row) => hydrateRecord(db, row)));
}

export async function getRecord(db: SQLiteDatabase, id: string): Promise<HealthRecord | null> {
  const row = await db.getFirstAsync<RecordRow>('SELECT * FROM records WHERE id = ?', id);
  return row ? hydrateRecord(db, row) : null;
}

export async function findLikelyDuplicate(
  db: SQLiteDatabase,
  candidate: NewHealthRecord,
  excludeId?: string,
): Promise<HealthRecord | null> {
  const candidates = await queryRecords(db, {
    types: [candidate.type],
    startAt: candidate.eventAt - 5 * 60 * 1000,
    endAt: candidate.eventAt + 5 * 60 * 1000,
  });
  return (
    candidates.find((record) => record.id !== excludeId && isLikelyDuplicate(candidate, record)) ??
    null
  );
}

export async function createRecord(
  db: SQLiteDatabase,
  record: NewHealthRecord,
  saveDespiteDuplicate = false,
): Promise<DuplicateCheckResult> {
  const duplicate = await findLikelyDuplicate(db, record);
  if (duplicate && !saveDespiteDuplicate) return { duplicate };

  const id = createId(record.type);
  const now = Date.now();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync(
      `INSERT INTO records (
        id, type, event_at, timezone, timezone_offset_minutes, created_at, modified_at, notes, source,
        evidence_photo_uri
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      record.type,
      record.eventAt,
      record.timezone,
      record.timezoneOffsetMinutes,
      now,
      now,
      record.notes?.trim() || null,
      record.source,
      record.evidencePhotoUri ?? null,
    );
    await insertDetails(transaction, id, record);
  });
  const saved = await getRecord(db, id);
  emitRecordChange();
  return { duplicate, saved: saved ?? undefined };
}

export async function updateRecord(db: SQLiteDatabase, record: HealthRecord): Promise<void> {
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync(
      `UPDATE records SET event_at = ?, timezone = ?, timezone_offset_minutes = ?,
        modified_at = ?, notes = ?, source = ?, evidence_photo_uri = ? WHERE id = ?`,
      record.eventAt,
      record.timezone,
      record.timezoneOffsetMinutes,
      Date.now(),
      record.notes?.trim() || null,
      record.source,
      record.evidencePhotoUri ?? null,
      record.id,
    );
    const detailTables = {
      glucose: 'glucose_readings',
      weight: 'weight_readings',
      insulin: 'insulin_doses',
      meal: 'meal_entries',
    } as const;
    await transaction.runAsync(
      `DELETE FROM ${detailTables[record.type]} WHERE record_id = ?`,
      record.id,
    );
    if (record.type === 'meal') {
      await transaction.runAsync('DELETE FROM meal_components WHERE meal_id = ?', record.id);
    }
    await insertDetails(transaction, record.id, record);
  });
  emitRecordChange();
}

export async function deleteRecord(db: SQLiteDatabase, id: string): Promise<HealthRecord | null> {
  const existing = await getRecord(db, id);
  if (!existing) return null;
  await db.runAsync('DELETE FROM records WHERE id = ?', id);
  emitRecordChange();
  return existing;
}

export async function getInsulinNames(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ name: string }>(
    'SELECT name FROM insulin_names ORDER BY last_used_at DESC',
  );
  return rows.map((row) => row.name);
}

export async function deleteAllRecords(db: SQLiteDatabase): Promise<SQLiteRunResult> {
  const result = await db.runAsync('DELETE FROM records');
  await db.runAsync('DELETE FROM insulin_names');
  emitRecordChange();
  return result;
}
