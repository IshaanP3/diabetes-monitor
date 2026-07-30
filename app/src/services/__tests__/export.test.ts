import { recordsToCsv } from '@/services/export';
import type { MealEntry } from '@/domain/models';

const meal: MealEntry = {
  id: 'meal-1',
  type: 'meal',
  title: 'Fictional test meal',
  eventAt: Date.UTC(2026, 0, 1),
  timezone: 'Asia/Jakarta',
  timezoneOffsetMinutes: 420,
  createdAt: Date.UTC(2026, 0, 1),
  modifiedAt: Date.UTC(2026, 0, 1),
  source: 'manual',
  retainPhotos: false,
  components: [],
  nutrition: {
    carbohydratesGrams: 20,
    sugarGrams: 5,
    confidence: 'low',
    provider: 'test fixture',
    isEstimate: true,
  },
};

describe('CSV export', () => {
  it('labels meal nutrition as estimated and includes timezone', () => {
    const csv = recordsToCsv([meal]);
    expect(csv).toContain('estimated sugar');
    expect(csv).toContain('"yes"');
    expect(csv).toContain('Asia/Jakarta');
  });
});
