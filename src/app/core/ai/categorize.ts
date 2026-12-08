import { CATEGORIES, type Category, CATEGORY_VALUES } from '../pantry/pantry';
import { InvalidAiResponse } from './parse-response';

/** Instrucciones de la llamada pequeña que clasifica ingredientes de la despensa. */
export const CATEGORIZE_INSTRUCTION = `Clasificas ingredientes de cocina de una despensa doméstica española.

Para cada ingrediente de la lista, en el mismo orden, elige una sola categoría:
${CATEGORIES.map((c) => `- ${c.value}: ${c.label}`).join('\n')}

- «basics» es lo que casi siempre hay y se usa en todo: sal, aceite, azúcar, vinagre, agua.
- «fridge» es lo que se guarda en frío: lácteos, huevos, carne, pescado, embutido.
- «dry» es lo que se guarda seco y dura: arroz, pasta, legumbres, harina, conservas, frutos secos.
- «spices» son especias, hierbas secas y condimentos en polvo.
- «produce» son verduras, frutas y hierbas frescas.

Responde en JSON con el esquema indicado.`;

export const CATEGORIZE_SCHEMA = {
  type: 'object',
  properties: {
    categories: {
      type: 'array',
      items: { type: 'string', enum: [...CATEGORY_VALUES] },
    },
  },
  required: ['categories'],
} as const;

export function buildCategorizePrompt(names: string[]): string {
  return `Ingredientes:\n${names.map((name, i) => `${i + 1}. ${name}`).join('\n')}`;
}

/** Lee la respuesta: una categoría por ingrediente, en el mismo orden. */
export function parseCategories(text: string, count: number): Category[] {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new InvalidAiResponse('no es JSON');
  }
  const list = (json as { categories?: unknown })?.categories;
  if (!Array.isArray(list) || list.length !== count) {
    throw new InvalidAiResponse(`se esperaban ${count} categorías`);
  }
  return list.map((value, i) => {
    if (!CATEGORY_VALUES.includes(value as Category)) {
      throw new InvalidAiResponse(`categoría ${i + 1} no válida`);
    }
    return value as Category;
  });
}
