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

/** Palabras que no se pasan a singular aunque acaben en «s». */
const KEEP = new Set(['de', 'del', 'en', 'con', 'sin', 'y', 'o', 'a', 'al', 'las', 'los', 'mas']);

/** Singular aproximado de una palabra: basta con que sea el mismo en las dos versiones. */
function singular(word: string): string {
  if (word.length <= 3 || KEEP.has(word) || !word.endsWith('s')) return word;
  if (word.endsWith('ces')) return `${word.slice(0, -3)}z`;
  if (/[lnrdj]es$/.test(word)) return word.slice(0, -2);
  return word.slice(0, -1);
}

/**
 * Clave de un ingrediente (`nameKey`): minúsculas, sin tildes ni signos y en
 * singular. Sirve para reconocer el mismo ingrediente aunque cambie la forma
 * de escribirlo, entre dos versiones de una receta o frente a la despensa.
 */
export function ingredientKey(name: string): string {
  return normalizeText(name.replace(/[^\p{L}\p{N}\s]/gu, ' '))
    .split(' ')
    .filter(Boolean)
    .map(singular)
    .join(' ');
}
