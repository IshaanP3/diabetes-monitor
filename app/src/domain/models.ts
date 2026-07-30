export type RecordSource = 'manual';
export type RecordType = 'glucose' | 'weight' | 'insulin' | 'meal';
export type GlucoseUnit = 'mg/dL' | 'mmol/L';
export type WeightUnit = 'kg' | 'lb';
export type MealContext = 'Before meal' | 'After meal' | 'Fasting' | 'Bedtime' | 'Other';
export type InsulinCategory = 'Rapid-acting' | 'Long-acting' | 'Other';
export type NutritionConfidence = 'low' | 'medium' | 'high';

export interface RecordBase {
  id: string;
  type: RecordType;
  eventAt: number;
  timezone: string;
  timezoneOffsetMinutes: number;
  createdAt: number;
  modifiedAt: number;
  notes?: string;
  source: RecordSource;
  evidencePhotoUri?: string;
}

export interface GlucoseReading extends RecordBase {
  type: 'glucose';
  value: number;
  unit: GlucoseUnit;
  context?: MealContext;
}

export interface WeightReading extends RecordBase {
  type: 'weight';
  value: number;
  unit: WeightUnit;
}

export interface InsulinDose extends RecordBase {
  type: 'insulin';
  insulinName: string;
  doseUnits: number;
  category?: InsulinCategory;
  relatedMealId?: string;
}

export interface MealComponent {
  id: string;
  mealId: string;
  foodName: string;
  weightGrams: number;
  carbohydratesGrams: number;
  sugarGrams: number;
  confidence: NutritionConfidence;
  source: RecordSource;
}

export interface NutritionEstimate {
  carbohydratesGrams: number;
  sugarGrams: number;
  confidence: NutritionConfidence;
  provider: string;
  sourceName?: string;
  sourceUrl?: string;
  isEstimate: true;
}

export interface MealEntry extends RecordBase {
  type: 'meal';
  title: string;
  confirmedWeightGrams?: number;
  mealPhotoUri?: string;
  scalePhotoUri?: string;
  retainPhotos: boolean;
  components: MealComponent[];
  nutrition: NutritionEstimate;
}

export type HealthRecord = GlucoseReading | WeightReading | InsulinDose | MealEntry;
export type NewHealthRecord =
  | Omit<GlucoseReading, 'id' | 'createdAt' | 'modifiedAt'>
  | Omit<WeightReading, 'id' | 'createdAt' | 'modifiedAt'>
  | Omit<InsulinDose, 'id' | 'createdAt' | 'modifiedAt'>
  | Omit<MealEntry, 'id' | 'createdAt' | 'modifiedAt'>;

export interface UserPreferences {
  glucoseUnit: GlucoseUnit;
  weightUnit: WeightUnit;
  locale: string;
}

export interface RecordQuery {
  types?: RecordType[];
  startAt?: number;
  endAt?: number;
}

export interface DuplicateCheckResult {
  duplicate: HealthRecord | null;
  saved?: HealthRecord;
}
