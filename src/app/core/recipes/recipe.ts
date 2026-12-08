/** Modelos de receta compartidos por la IA, Firestore y las pantallas. */

export const UNITS = ['g', 'kg', 'ml', 'l', 'cda', 'cdta', 'ud', 'pizca'] as const;
export type Unit = (typeof UNITS)[number];

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Fácil',
  medium: 'Media',
  hard: 'Difícil',
};

export interface Ingredient {
  name: string;
  /** null para «al gusto». */
  quantity: number | null;
  /** null para ingredientes contables sin unidad clara o «al gusto». */
  unit: Unit | null;
  /** Lo que dijo la IA al generar; en las pantallas se recalcula con la despensa. */
  inPantry: boolean;
}

/** Ingrediente que se usa en un paso: posición en la lista y cantidad en ese paso. */
export interface StepIngredient {
  index: number;
  quantity: number | null;
}

export interface Step {
  title: string;
  text: string;
  /** Minutos del temporizador del paso, si tiene uno. */
  minutes: number | null;
  ingredients: StepIngredient[];
}

export interface Recipe {
  title: string;
  description: string;
  cuisine: string;
  difficulty: Difficulty;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  ingredients: Ingredient[];
  steps: Step[];
  tips: string[];
  /** Descripción visual breve del plato para generar la imagen. */
  imagePrompt: string;
}

/** Pregunta de Simmer cuando a la petición le falta algo importante. */
export interface AiQuestion {
  text: string;
  /** Respuestas rápidas; «Decide tú» la añade la app. */
  options: string[];
}

export type AiResponse =
  { type: 'question'; question: AiQuestion } | { type: 'recipe'; recipe: Recipe };

export function totalMinutes(recipe: Pick<Recipe, 'prepMinutes' | 'cookMinutes'>): number {
  return recipe.prepMinutes + recipe.cookMinutes;
}

/** Solo el contenido de una receta, sin los datos con los que se guarda. */
export function recipeOf(value: Recipe): Recipe {
  return {
    title: value.title,
    description: value.description,
    cuisine: value.cuisine,
    difficulty: value.difficulty,
    prepMinutes: value.prepMinutes,
    cookMinutes: value.cookMinutes,
    servings: value.servings,
    ingredients: value.ingredients,
    steps: value.steps,
    tips: value.tips,
    imagePrompt: value.imagePrompt,
  };
}
