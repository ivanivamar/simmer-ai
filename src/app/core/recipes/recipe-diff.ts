import { ingredientKey, normalizeText } from './normalize';
import { scaleQuantity } from './quantities';
import type { Ingredient, Recipe, Step, Unit } from './recipe';

/** Cantidad de un ingrediente, sin el resto de datos. */
export interface Amount {
  quantity: number | null;
  unit: Unit | null;
}

/**
 * Una fila de la lista de ingredientes tras un cambio. Las cantidades de las
 * filas quitadas y las de «antes» vienen ya en las raciones de la receta nueva,
 * para que se lean igual que el resto de la lista.
 */
export type IngredientRow =
  | { kind: 'same' | 'new'; ingredient: Ingredient }
  | { kind: 'changed'; ingredient: Ingredient; before: Amount }
  | { kind: 'removed'; ingredient: Ingredient };

export interface RecipeDiff {
  /** Ingredientes de la receta nueva en su orden, con los quitados donde estaban. */
  ingredients: IngredientRow[];
  /** Por cada paso de la receta nueva, si es nuevo o ha cambiado. */
  changedSteps: boolean[];
  /** Pasos de menos respecto a la versión anterior. */
  removedSteps: number;
  hasChanges: boolean;
}

/** Gramos y mililitros como base, para que 0,5 kg y 500 g sean lo mismo. */
function base({ quantity, unit }: Amount): Amount {
  if (quantity === null) return { quantity, unit };
  if (unit === 'kg') return { quantity: quantity * 1000, unit: 'g' };
  if (unit === 'l') return { quantity: quantity * 1000, unit: 'ml' };
  return { quantity, unit };
}

function sameAmount(a: Amount, b: Amount): boolean {
  const x = base(a);
  const y = base(b);
  if (x.unit !== y.unit) return false;
  if (x.quantity === null || y.quantity === null) return x.quantity === y.quantity;
  return Math.abs(x.quantity - y.quantity) <= Math.max(Math.abs(y.quantity), 1) * 0.01;
}

function sameStep(a: Step, b: Step): boolean {
  return (
    normalizeText(a.title) === normalizeText(b.title) &&
    normalizeText(a.text) === normalizeText(b.text) &&
    (a.minutes ?? null) === (b.minutes ?? null)
  );
}

/**
 * Qué ha cambiado de una versión a otra de una receta. Los ingredientes se
 * emparejan por su clave (`nameKey`) y se comparan por ración; los pasos, por
 * posición y, si no coinciden ahí, por su texto en cualquier otra posición.
 */
export function diffRecipes(previous: Recipe, next: Recipe): RecipeDiff {
  // Cantidades de antes en las raciones de ahora.
  const scaled = (i: Ingredient): Ingredient => ({
    ...i,
    quantity: scaleQuantity(i.quantity, previous.servings, next.servings),
  });

  // Ingrediente anterior que corresponde a cada uno de los nuevos.
  const unused = new Map<string, number[]>();
  previous.ingredients.forEach((ingredient, index) => {
    const key = ingredientKey(ingredient.name);
    unused.set(key, [...(unused.get(key) ?? []), index]);
  });
  const matchOf = next.ingredients.map(
    (ingredient) => unused.get(ingredientKey(ingredient.name))?.shift() ?? null,
  );
  const matched = new Map<number, number>();
  matchOf.forEach((p, n) => p !== null && matched.set(p, n));

  // Cada quitado va detrás del ingrediente que lo precedía en la versión
  // anterior (o al principio si no había ninguno que siga en la receta).
  const removedAfter = new Map<number, Ingredient[]>();
  let anchor = -1;
  previous.ingredients.forEach((ingredient, p) => {
    const n = matched.get(p);
    if (n !== undefined) {
      anchor = n;
      return;
    }
    removedAfter.set(anchor, [...(removedAfter.get(anchor) ?? []), scaled(ingredient)]);
  });

  const removedRows = (n: number): IngredientRow[] =>
    (removedAfter.get(n) ?? []).map((ingredient) => ({ kind: 'removed', ingredient }));

  const ingredients: IngredientRow[] = [...removedRows(-1)];
  next.ingredients.forEach((ingredient, n) => {
    const p = matchOf[n];
    if (p === null) {
      ingredients.push({ kind: 'new', ingredient });
    } else {
      const before = scaled(previous.ingredients[p]);
      ingredients.push(
        sameAmount(before, ingredient)
          ? { kind: 'same', ingredient }
          : {
              kind: 'changed',
              ingredient,
              before: { quantity: before.quantity, unit: before.unit },
            },
      );
    }
    ingredients.push(...removedRows(n));
  });

  // Pasos: primero en la misma posición; si no, el mismo texto en otra.
  const usedSteps = new Set<number>();
  const changedSteps = next.steps.map((s, i) => {
    const same = previous.steps[i] && sameStep(previous.steps[i], s);
    if (same) usedSteps.add(i);
    return !same;
  });
  next.steps.forEach((s, i) => {
    if (!changedSteps[i]) return;
    const moved = previous.steps.findIndex((p, j) => !usedSteps.has(j) && sameStep(p, s));
    if (moved >= 0) {
      usedSteps.add(moved);
      changedSteps[i] = false;
    }
  });
  const removedSteps = Math.max(0, previous.steps.length - next.steps.length);

  return {
    ingredients,
    changedSteps,
    removedSteps,
    hasChanges:
      removedSteps > 0 ||
      changedSteps.some(Boolean) ||
      ingredients.some((row) => row.kind !== 'same'),
  };
}
