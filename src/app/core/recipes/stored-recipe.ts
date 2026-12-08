import type { RequestOptions } from '../ai/prompt';
import type { Recipe } from './recipe';

/** Último cambio pedido a Simmer, con la versión anterior para deshacerlo. */
export interface RecipeChange {
  request: string;
  at: Date | null;
  previous: Recipe;
}

/** Receta tal como se guarda en users/{uid}/recipes/{id}. */
export interface StoredRecipe extends Recipe {
  id: string;
  /** Petición con la que se generó. */
  prompt: string;
  paramsUsed: RequestOptions;
  searchText: string;
  rating: -1 | 0 | 1;
  favorite: boolean;
  cookedAt: Date[];
  /** Solo se conserva un nivel; desaparece al deshacer o al dar el cambio por bueno. */
  lastChange: RecipeChange | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}
