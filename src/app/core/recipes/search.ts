import { normalizeText, searchTextOf } from './normalize';
import type { StoredRecipe } from './stored-recipe';

/**
 * Recetas que contienen todas las palabras de la búsqueda en el título, la
 * cocina o los ingredientes, sin distinguir mayúsculas ni tildes.
 */
export function searchRecipes<T extends StoredRecipe>(recipes: readonly T[], text: string): T[] {
  const words = normalizeText(text).split(' ').filter(Boolean);
  if (words.length === 0) return [...recipes];
  return recipes.filter((recipe) => {
    // Las recetas antiguas o de prueba pueden no tener el texto calculado.
    const haystack = recipe.searchText || searchTextOf(recipe);
    return words.every((word) => haystack.includes(word));
  });
}
