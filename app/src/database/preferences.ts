import type { SQLiteDatabase } from 'expo-sqlite';

import type { GlucoseUnit, UserPreferences, WeightUnit } from '@/domain/models';

export const DEFAULT_PREFERENCES: UserPreferences = {
  glucoseUnit: 'mg/dL',
  weightUnit: 'kg',
  locale: 'en-ID',
};

export async function getPreferences(db: SQLiteDatabase): Promise<UserPreferences> {
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM user_preferences',
  );
  const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  return {
    glucoseUnit: (stored.glucoseUnit as GlucoseUnit | undefined) ?? DEFAULT_PREFERENCES.glucoseUnit,
    weightUnit: (stored.weightUnit as WeightUnit | undefined) ?? DEFAULT_PREFERENCES.weightUnit,
    locale: stored.locale ?? DEFAULT_PREFERENCES.locale,
  };
}

export async function setPreference(
  db: SQLiteDatabase,
  key: keyof UserPreferences,
  value: string,
): Promise<void> {
  await db.runAsync(
    'INSERT INTO user_preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}
