/** Texto en minúsculas, sin tildes y con los espacios colapsados, para buscar y comparar. */
export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Texto en el que busca la búsqueda de recetas: título, cocina e ingredientes. */
export function searchTextOf(recipe: {
  title: string;
  cuisine: string;
  ingredients: { name: string }[];
}): string {
  return normalizeText(
    [recipe.title, recipe.cuisine, ...recipe.ingredients.map((i) => i.name)].join(' '),
  );
}
