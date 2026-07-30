import catalog from '@/data/usda-food-catalog.json';

export interface FoodCatalogItem {
  id: number;
  name: string;
  carbohydrate: number;
  sugar: number;
}

export const FOOD_CATALOG_SOURCE_NAME = 'USDA FoodData Central FNDDS 2021–2023';
export const FOOD_CATALOG_SOURCE_URL = 'https://fdc.nal.usda.gov/download-datasets/';

const foods = catalog as FoodCatalogItem[];

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('en-US')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function matchScore(name: string, query: string): number | undefined {
  if (name === query) return 0;
  if (name.startsWith(query)) return 1;
  if (name.split(' ').some((word) => word.startsWith(query))) return 2;
  const queryWords = query.split(' ');
  if (queryWords.every((word) => name.includes(word))) return 3;
  return undefined;
}

export function searchFoodCatalog(query: string, limit = 8): FoodCatalogItem[] {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return [];
  return foods
    .map((food) => ({ food, score: matchScore(normalize(food.name), normalizedQuery) }))
    .filter(
      (result): result is { food: FoodCatalogItem; score: number } => result.score !== undefined,
    )
    .sort(
      (left, right) =>
        left.score - right.score ||
        left.food.name.length - right.food.name.length ||
        left.food.name.localeCompare(right.food.name, 'en'),
    )
    .slice(0, Math.max(0, limit))
    .map((result) => result.food);
}

export function findFoodCatalogItem(id: number): FoodCatalogItem | undefined {
  return foods.find((food) => food.id === id);
}

export function foodCatalogDetailsUrl(id: number): string {
  return `https://fdc.nal.usda.gov/fdc-app.html#/food-details/${id}/nutrients`;
}

export function foodCatalogSize(): number {
  return foods.length;
}
