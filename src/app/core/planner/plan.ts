import {
  hasIngredient,
  planShoppingAdd,
  type ShoppingItem,
  type ShoppingWrite,
} from '../pantry/pantry';
import { ingredientKey } from '../recipes/normalize';
import type { Recipe, Unit } from '../recipes/recipe';
import { type Meal, parseSlotKey } from './week';

/** Idea de Simmer para un hueco: solo el título, hasta que se confirma y se escribe la receta. */
export interface Proposal {
  title: string;
  description: string;
  cuisine: string;
}

/** Un hueco tiene una receta guardada o una propuesta de Simmer pendiente de confirmar. */
export type Slot = { recipeId: string } | { proposal: Proposal };

/** La semana en users/{uid}/plans/{weekId}: los huecos ocupados, por clave «fecha_comida». */
export interface WeekPlan {
  weekId: string;
  slots: Record<string, Slot>;
}

export const isProposal = (slot: Slot | undefined): slot is { proposal: Proposal } =>
  !!slot && 'proposal' in slot;

export const recipeIdOf = (slot: Slot | undefined): string | null =>
  slot && 'recipeId' in slot ? slot.recipeId : null;

/** Lee un hueco de Firestore; null si no tiene una forma válida. */
export function slotFrom(value: unknown): Slot | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  if (typeof data['recipeId'] === 'string' && data['recipeId']) {
    return { recipeId: data['recipeId'] };
  }
  const proposal = data['proposal'] as Record<string, unknown> | undefined;
  if (proposal && typeof proposal['title'] === 'string' && proposal['title']) {
    return {
      proposal: {
        title: proposal['title'],
        description: typeof proposal['description'] === 'string' ? proposal['description'] : '',
        cuisine: typeof proposal['cuisine'] === 'string' ? proposal['cuisine'] : '',
      },
    };
  }
  return null;
}

export function planFrom(weekId: string, data: Record<string, unknown> | undefined): WeekPlan {
  const slots: Record<string, Slot> = {};
  const raw = (data?.['slots'] ?? {}) as Record<string, unknown>;
  for (const [key, value] of Object.entries(raw)) {
    const slot = slotFrom(value);
    if (slot && parseSlotKey(key)) slots[key] = slot;
  }
  return { weekId, slots };
}

/** Un hueco libre que se le pide a Simmer que rellene. */
export interface OpenSlot {
  key: string;
  date: string;
  meal: Meal;
}

/**
 * Lo que hay que añadir a la compra para las recetas de la semana: lo que no
 * está en la despensa, sumando el mismo ingrediente con la misma unidad de
 * varias recetas. No vuelve a añadir lo que ya está en la lista por esa misma
 * receta, así que pulsar dos veces no duplica nada.
 */
export function planWeekShopping(
  recipes: { id: string; recipe: Recipe }[],
  pantry: Set<string>,
  list: ShoppingItem[],
): ShoppingWrite[] {
  const already = new Set(
    list
      .filter((item) => !item.checked)
      .flatMap((item) => item.sourceRecipeIds.map((id) => `${item.nameKey}|${id}`)),
  );
  const groups = new Map<
    string,
    { name: string; quantity: number | null; unit: Unit | null; recipeIds: string[] }
  >();
  for (const { id, recipe } of recipes) {
    for (const ingredient of recipe.ingredients) {
      const key = ingredientKey(ingredient.name);
      if (!key || hasIngredient(pantry, key) || already.has(`${key}|${id}`)) continue;
      const group = `${key}|${ingredient.unit ?? ''}`;
      const current = groups.get(group);
      if (current) {
        current.quantity =
          current.quantity === null && ingredient.quantity === null
            ? null
            : (current.quantity ?? 0) + (ingredient.quantity ?? 0);
        if (!current.recipeIds.includes(id)) current.recipeIds.push(id);
      } else {
        groups.set(group, {
          name: ingredient.name,
          quantity: ingredient.quantity,
          unit: ingredient.unit,
          recipeIds: [id],
        });
      }
    }
  }
  return [...groups.values()].map((group) => {
    const write = planShoppingAdd(list, {
      name: group.name,
      quantity: group.quantity,
      unit: group.unit,
    });
    if (write.kind === 'create') write.item.sourceRecipeIds = group.recipeIds;
    else {
      write.patch.sourceRecipeIds = [
        ...new Set([...write.patch.sourceRecipeIds, ...group.recipeIds]),
      ];
    }
    return write;
  });
}
