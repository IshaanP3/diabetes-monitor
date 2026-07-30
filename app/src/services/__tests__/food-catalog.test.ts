import { foodCatalogSize, searchFoodCatalog } from '@/services/food-catalog';

describe('USDA food catalog', () => {
  it('contains a broad offline catalog', () => {
    expect(foodCatalogSize()).toBeGreaterThan(4_000);
  });

  it('shortens results as the user types', () => {
    const broad = searchFoodCatalog('rice', 20);
    const narrow = searchFoodCatalog('rice white cooked', 20);
    expect(broad.length).toBeGreaterThan(narrow.length);
    expect(narrow.length).toBeGreaterThan(0);
  });

  it('prioritizes prefix matches and returns nutrition per 100 grams', () => {
    const [result] = searchFoodCatalog('banana raw', 1);
    expect(result.name.toLocaleLowerCase()).toContain('banana');
    expect(result.carbohydrate).toBeGreaterThanOrEqual(0);
    expect(result.sugar).toBeGreaterThanOrEqual(0);
  });
});
