import type { HealthRecord } from '@/domain/models';
import { convertGlucose } from '@/domain/units';

export const GENERAL_GLUCOSE_LOW_MG_DL = 70;
export const GENERAL_GLUCOSE_HIGH_MG_DL = 180;

export interface GlucoseWarning {
  level: 'low' | 'high';
  title: string;
  message: string;
}

export function getLatestGlucoseWarning(records: HealthRecord[]): GlucoseWarning | null {
  const latest = records
    .filter((record) => record.type === 'glucose')
    .sort((left, right) => right.eventAt - left.eventAt)[0];
  if (!latest || latest.type !== 'glucose') return null;

  const mgDl = convertGlucose(latest.value, latest.unit, 'mg/dL');
  const displayedValue = `${latest.value} ${latest.unit}`;
  if (mgDl < GENERAL_GLUCOSE_LOW_MG_DL) {
    return {
      level: 'low',
      title: 'Latest blood sugar check was low',
      message: `${displayedValue} is below the app’s common general reference range of 70–180 mg/dL. Be wary and follow the instructions provided by your clinician; individual targets can differ.`,
    };
  }
  if (mgDl > GENERAL_GLUCOSE_HIGH_MG_DL) {
    return {
      level: 'high',
      title: 'Latest blood sugar check was high',
      message: `${displayedValue} is above the app’s common general reference range of 70–180 mg/dL. Be wary and follow the instructions provided by your clinician; individual targets can differ.`,
    };
  }
  return null;
}
