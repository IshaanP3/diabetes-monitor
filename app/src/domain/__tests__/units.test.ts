import { convertGlucose, convertWeight } from '@/domain/units';

describe('unit conversions', () => {
  it('round-trips glucose values without changing the original', () => {
    const original = 180;
    const mmol = convertGlucose(original, 'mg/dL', 'mmol/L');
    expect(convertGlucose(mmol, 'mmol/L', 'mg/dL')).toBeCloseTo(original, 8);
    expect(original).toBe(180);
  });

  it('round-trips weight values', () => {
    const original = 60;
    expect(convertWeight(convertWeight(original, 'kg', 'lb'), 'lb', 'kg')).toBeCloseTo(original, 8);
  });
});
