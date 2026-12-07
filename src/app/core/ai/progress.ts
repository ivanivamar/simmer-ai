/**
 * Lo que se sabe de una receta mientras la IA la escribe, a partir del JSON
 * parcial recibido. El modelo escribe las propiedades en el orden del
 * esquema, así que la aparición de cada clave marca el final de la anterior.
 */
export interface GenerationProgress {
  /** La IA está haciendo una pregunta en lugar de escribir una receta. */
  asking: boolean;
  title: string | null;
  ingredientCount: number | null;
  stepsDone: boolean;
}

const unescape = (s: string) => {
  try {
    return JSON.parse(`"${s}"`) as string;
  } catch {
    return s;
  }
};

export function readProgress(partial: string): GenerationProgress {
  const asking = /"type"\s*:\s*"question"/.test(partial);
  const title = /"title"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(partial);
  const recipeStart = partial.indexOf('"recipe"');
  const afterRecipe = recipeStart >= 0 ? partial.slice(recipeStart) : '';
  const stepsKey = afterRecipe.indexOf('"steps"');
  let ingredientCount: number | null = null;
  if (stepsKey >= 0) {
    const ingredientsPart = afterRecipe.slice(afterRecipe.indexOf('"ingredients"'), stepsKey);
    ingredientCount = (ingredientsPart.match(/"name"\s*:/g) ?? []).length;
  }
  return {
    asking,
    // El primer "title" tras "recipe" es el de la receta; los de los pasos vienen después.
    title: recipeStart >= 0 && title && title.index > recipeStart ? unescape(title[1]) : null,
    ingredientCount,
    stepsDone: /"tips"\s*:/.test(afterRecipe),
  };
}
