import type { TagColor } from '../../shared/tag/tag';
import { ingredientKey } from '../recipes/normalize';
import type { Unit } from '../recipes/recipe';

/** Categorías de la despensa: lista cerrada que asigna la IA. */
export const CATEGORIES = [
  { value: 'produce', label: 'Verduras y frutas', color: 'green' },
  { value: 'dry', label: 'Despensa seca', color: 'yellow' },
  { value: 'spices', label: 'Especias', color: 'red' },
  { value: 'fridge', label: 'Nevera', color: 'blue' },
  { value: 'basics', label: 'Básicos', color: 'violet' },
] as const satisfies readonly { value: string; label: string; color: TagColor }[];

export type Category = (typeof CATEGORIES)[number]['value'];

export const CATEGORY_VALUES = CATEGORIES.map((c) => c.value) as Category[];

export const categoryOf = (value: Category | null) =>
  CATEGORIES.find((c) => c.value === value) ?? null;

/** Un ingrediente que hay en casa. Sin cantidades: está o no está. */
export interface PantryItem {
  id: string;
  name: string;
  nameKey: string;
  /** null hasta que la IA la asigna (por ejemplo, si se añadió sin conexión). */
  category: Category | null;
  createdAt: Date | null;
}

/** Un artículo de la lista de la compra. */
export interface ShoppingItem {
  id: string;
  name: string;
  nameKey: string;
  quantity: number | null;
  unit: Unit | null;
  /** Ya está en el carro. */
  checked: boolean;
  /** Recetas de las que viene; vacío si se añadió a mano. */
  sourceRecipeIds: string[];
  createdAt: Date | null;
}

/** Lo que se pide añadir a la compra, antes de fusionarlo con lo que ya hay. */
export interface ShoppingRequest {
  name: string;
  quantity: number | null;
  unit: Unit | null;
  recipeId?: string;
}

export type ShoppingWrite =
  | { kind: 'create'; item: Omit<ShoppingItem, 'id' | 'createdAt'> }
  | { kind: 'update'; id: string; patch: Pick<ShoppingItem, 'quantity' | 'sourceRecipeIds'> };

/** Nombre limpio para guardar: sin espacios de más y con la primera en mayúscula. */
export function cleanName(name: string): string {
  const trimmed = name.replace(/\s+/g, ' ').trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/**
 * Cómo añadir algo a la compra: si ya hay un artículo sin comprar con el
 * mismo ingrediente y la misma unidad, se suman las cantidades y se apunta la
 * receta; si no, se crea uno nuevo.
 */
export function planShoppingAdd(list: ShoppingItem[], request: ShoppingRequest): ShoppingWrite {
  const nameKey = ingredientKey(request.name);
  const sources = request.recipeId ? [request.recipeId] : [];
  const same = list.find(
    (item) => !item.checked && item.nameKey === nameKey && item.unit === request.unit,
  );
  if (same) {
    const quantity =
      same.quantity === null && request.quantity === null
        ? null
        : (same.quantity ?? 0) + (request.quantity ?? 0);
    return {
      kind: 'update',
      id: same.id,
      patch: { quantity, sourceRecipeIds: [...new Set([...same.sourceRecipeIds, ...sources])] },
    };
  }
  return {
    kind: 'create',
    item: {
      name: cleanName(request.name),
      nameKey,
      quantity: request.quantity,
      unit: request.unit,
      checked: false,
      sourceRecipeIds: sources,
    },
  };
}

/** Claves de lo que hay en la despensa, para saber qué falta de una receta. */
export function pantryKeys(pantry: PantryItem[]): Set<string> {
  return new Set(pantry.map((item) => item.nameKey));
}

/** Palabras tras las que el nombre ya es otro ingrediente («leche» → «leche de coco»). */
const LINKS = new Set(['de', 'del', 'con', 'en']);

/** Si una clave es la otra con más detalle detrás: «arroz» y «arroz basmati». */
function isVariety(general: string, specific: string): boolean {
  if (!specific.startsWith(`${general} `)) return false;
  const next = specific.slice(general.length + 1).split(' ')[0];
  return !LINKS.has(next);
}

/**
 * Si lo que pide una receta está en la despensa: el mismo ingrediente o una
 * variedad suya («arroz» cubre «arroz basmati»), pero no otro distinto que
 * empiece igual («leche» no cubre «leche de coco»).
 */
export function hasIngredient(pantry: Set<string>, key: string): boolean {
  if (pantry.has(key)) return true;
  for (const have of pantry) {
    if (isVariety(have, key) || isVariety(key, have)) return true;
  }
  return false;
}

/**
 * Sugerencias para el alta rápida: ingredientes usados en las recetas que aún
 * no están en la despensa, sin repetir y en orden alfabético.
 */
export function pantrySuggestions(usedNames: string[], pantry: PantryItem[]): string[] {
  const have = pantryKeys(pantry);
  const seen = new Map<string, string>();
  for (const name of usedNames) {
    const key = ingredientKey(name);
    if (key && !have.has(key) && !seen.has(key)) seen.set(key, cleanName(name));
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, 'es'));
}
