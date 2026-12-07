import type { RequestOptions } from '../ai/prompt';
import type { Recipe } from './recipe';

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
  createdAt: Date | null;
  updatedAt: Date | null;
}
