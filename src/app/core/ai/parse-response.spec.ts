import { SAMPLE_RECIPE } from '../../features/dev/sample-recipe';
import { InvalidAiResponse, parseAiResponse } from './parse-response';

const recipeJson = (patch: object = {}) =>
  JSON.stringify({ type: 'recipe', question: null, recipe: { ...SAMPLE_RECIPE, ...patch } });

describe('parseAiResponse', () => {
  it('acepta una receta válida', () => {
    expect(parseAiResponse(recipeJson())).toEqual({ type: 'recipe', recipe: SAMPLE_RECIPE });
  });

  it('acepta una pregunta y se queda con cuatro respuestas como mucho', () => {
    const json = JSON.stringify({
      type: 'question',
      question: { text: '¿Para cuántas personas?', options: ['1', '2', '4', '6', '8'] },
      recipe: null,
    });
    expect(parseAiResponse(json)).toEqual({
      type: 'question',
      question: { text: '¿Para cuántas personas?', options: ['1', '2', '4', '6'] },
    });
  });

  it.each([
    ['texto que no es JSON', 'hola'],
    ['un tipo desconocido', JSON.stringify({ type: 'otra cosa' })],
    ['una receta sin ingredientes', recipeJson({ ingredients: [] })],
    [
      'una unidad no métrica',
      recipeJson({ ingredients: [{ name: 'Leche', quantity: 1, unit: 'cup', inPantry: false }] }),
    ],
    [
      'un paso que usa un ingrediente que no existe',
      recipeJson({
        steps: [{ title: 'x', text: 'y', minutes: null, ingredients: [{ index: 9, quantity: 1 }] }],
      }),
    ],
    ['una dificultad desconocida', recipeJson({ difficulty: 'extrema' })],
    ['un título vacío', recipeJson({ title: '  ' })],
  ])('rechaza %s', (_, json) => {
    expect(() => parseAiResponse(json)).toThrow(InvalidAiResponse);
  });

  it('acepta ingredientes «al gusto» y limpia espacios y consejos vacíos', () => {
    const parsed = parseAiResponse(recipeJson({ title: '  Curry  ', tips: ['  Uno ', '', 3] }));
    expect(parsed.type === 'recipe' && parsed.recipe.title).toBe('Curry');
    expect(parsed.type === 'recipe' && parsed.recipe.tips).toEqual(['Uno']);
    expect(parsed.type === 'recipe' && parsed.recipe.ingredients[5].quantity).toBeNull();
  });
});
