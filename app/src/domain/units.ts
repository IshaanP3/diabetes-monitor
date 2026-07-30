import type { GlucoseUnit, WeightUnit } from '@/domain/models';

const MG_DL_PER_MMOL_L = 18.0182;
const POUNDS_PER_KILOGRAM = 2.2046226218;

export function convertGlucose(value: number, from: GlucoseUnit, to: GlucoseUnit): number {
  if (from === to) return value;
  return from === 'mg/dL' ? value / MG_DL_PER_MMOL_L : value * MG_DL_PER_MMOL_L;
}

export function convertWeight(value: number, from: WeightUnit, to: WeightUnit): number {
  if (from === to) return value;
  return from === 'kg' ? value * POUNDS_PER_KILOGRAM : value / POUNDS_PER_KILOGRAM;
}

export function roundForUnit(value: number, unit: GlucoseUnit | WeightUnit): number {
  if (unit === 'mg/dL') return Math.round(value);
  return Math.round(value * 10) / 10;
}
