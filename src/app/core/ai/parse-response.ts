import {
  type AiResponse,
  DIFFICULTIES,
  type Ingredient,
  type Recipe,
  type Step,
  type StepIngredient,
  type Unit,
  UNITS,
} from '../recipes/recipe';

/** La IA ha devuelto algo que no cumple el esquema. */
export class InvalidAiResponse extends Error {
  constructor(reason: string) {
    super(`Respuesta de la IA no válida: ${reason}`);
    this.name = 'InvalidAiResponse';
  }
}

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function text(obj: Json, key: string, path: string): string {
  const value = obj[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new InvalidAiResponse(`${path}.${key} debe ser un texto`);
  }
  return value.trim();
}

function int(obj: Json, key: string, path: string, min: number, max = Infinity): number {
  const value = obj[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new InvalidAiResponse(`${path}.${key} debe ser un número entre ${min} y ${max}`);
  }
  return Math.round(value);
}

function quantity(value: unknown, path: string): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new InvalidAiResponse(`${path} debe ser una cantidad positiva o null`);
  }
  return value;
}

function list(obj: Json, key: string, path: string, min = 0): unknown[] {
  const value = obj[key];
  if (!Array.isArray(value) || value.length < min) {
    throw new InvalidAiResponse(`${path}.${key} debe ser una lista de al menos ${min}`);
  }
  return value;
}

function ingredient(raw: unknown, i: number): Ingredient {
  const path = `recipe.ingredients[${i}]`;
  if (!isObject(raw)) throw new InvalidAiResponse(`${path} no es un objeto`);
  const unit = raw['unit'] ?? null;
  if (unit !== null && !UNITS.includes(unit as Unit)) {
    throw new InvalidAiResponse(
      `${path}.unit «${String(unit)}» no es una unidad métrica permitida`,
    );
  }
  return {
    name: text(raw, 'name', path),
    quantity: quantity(raw['quantity'], `${path}.quantity`),
    unit: unit as Unit | null,
    inPantry: raw['inPantry'] === true,
  };
}

function step(raw: unknown, i: number, ingredientCount: number): Step {
  const path = `recipe.steps[${i}]`;
  if (!isObject(raw)) throw new InvalidAiResponse(`${path} no es un objeto`);
  const minutes = raw['minutes'] ?? null;
  return {
    title: text(raw, 'title', path),
    text: text(raw, 'text', path),
    minutes: minutes === null ? null : int(raw, 'minutes', path, 1, 24 * 60),
    ingredients: list(raw, 'ingredients', path).map((use, j): StepIngredient => {
      const usePath = `${path}.ingredients[${j}]`;
      if (!isObject(use)) throw new InvalidAiResponse(`${usePath} no es un objeto`);
      const index = int(use, 'index', usePath, 0, ingredientCount - 1);
      return { index, quantity: quantity(use['quantity'], `${usePath}.quantity`) };
    }),
  };
}

function recipe(raw: unknown): Recipe {
  if (!isObject(raw)) throw new InvalidAiResponse('falta la receta');
  const difficulty = raw['difficulty'];
  if (!DIFFICULTIES.includes(difficulty as Recipe['difficulty'])) {
    throw new InvalidAiResponse('recipe.difficulty no es válida');
  }
  const ingredients = list(raw, 'ingredients', 'recipe', 1).map(ingredient);
  return {
    title: text(raw, 'title', 'recipe'),
    description: text(raw, 'description', 'recipe'),
    cuisine: text(raw, 'cuisine', 'recipe'),
    difficulty: difficulty as Recipe['difficulty'],
    prepMinutes: int(raw, 'prepMinutes', 'recipe', 0, 24 * 60),
    cookMinutes: int(raw, 'cookMinutes', 'recipe', 0, 24 * 60),
    servings: int(raw, 'servings', 'recipe', 1, 12),
    ingredients,
    steps: list(raw, 'steps', 'recipe', 1).map((s, i) => step(s, i, ingredients.length)),
    tips: list(raw, 'tips', 'recipe')
      .filter((t): t is string => typeof t === 'string' && t.trim() !== '')
      .map((t) => t.trim()),
    imagePrompt: text(raw, 'imagePrompt', 'recipe'),
  };
}

/** Convierte el texto JSON de la IA en una respuesta validada, o lanza InvalidAiResponse. */
export function parseAiResponse(json: string): AiResponse {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new InvalidAiResponse('no es JSON');
  }
  if (!isObject(data)) throw new InvalidAiResponse('no es un objeto');

  if (data['type'] === 'question') {
    const q = data['question'];
    if (!isObject(q)) throw new InvalidAiResponse('falta la pregunta');
    const options = list(q, 'options', 'question', 1)
      .filter((o): o is string => typeof o === 'string' && o.trim() !== '')
      .map((o) => o.trim())
      .slice(0, 4);
    return { type: 'question', question: { text: text(q, 'text', 'question'), options } };
  }
  if (data['type'] === 'recipe') return { type: 'recipe', recipe: recipe(data['recipe']) };
  throw new InvalidAiResponse('type debe ser «question» o «recipe»');
}
