import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const inputPath = resolve(process.argv[2] ?? '.tmp-food-data/extracted/surveyDownload.json');
const outputPath = resolve(process.argv[3] ?? 'src/data/usda-food-catalog.json');

const source = JSON.parse(await readFile(inputPath, 'utf8'));
const foods = source.SurveyFoods.flatMap((food) => {
  const carbohydrate = food.foodNutrients?.find((item) => item.nutrient?.id === 1005)?.amount;
  const sugar = food.foodNutrients?.find((item) => item.nutrient?.id === 2000)?.amount;
  if (
    typeof food.fdcId !== 'number' ||
    typeof food.description !== 'string' ||
    typeof carbohydrate !== 'number' ||
    typeof sugar !== 'number' ||
    carbohydrate < 0 ||
    carbohydrate > 100 ||
    sugar < 0 ||
    sugar > 100
  ) {
    return [];
  }
  return [
    {
      id: food.fdcId,
      name: food.description.trim(),
      carbohydrate: Math.round(carbohydrate * 100) / 100,
      sugar: Math.round(sugar * 100) / 100,
    },
  ];
}).sort((left, right) => left.name.localeCompare(right.name, 'en'));

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(foods)}\n`, 'utf8');
console.log(`Generated ${foods.length} USDA food entries at ${outputPath}.`);
