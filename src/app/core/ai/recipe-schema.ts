import { DIFFICULTIES, UNITS } from '../recipes/recipe';

/**
 * Esquema de salida de la IA (JSON Schema). El orden de las propiedades es el
 * orden en que el modelo las escribe, y la pantalla de progreso lo usa:
 * primero el título, luego los ingredientes y después los pasos.
 */
export const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    type: { type: 'string', enum: ['question', 'recipe'] },
    question: {
      type: ['object', 'null'],
      properties: {
        text: { type: 'string' },
        options: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 4 },
      },
      required: ['text', 'options'],
    },
    recipe: {
      type: ['object', 'null'],
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        cuisine: { type: 'string' },
        difficulty: { type: 'string', enum: [...DIFFICULTIES] },
        prepMinutes: { type: 'integer', minimum: 0 },
        cookMinutes: { type: 'integer', minimum: 0 },
        servings: { type: 'integer', minimum: 1, maximum: 12 },
        ingredients: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              quantity: { type: ['number', 'null'] },
              unit: { anyOf: [{ type: 'string', enum: [...UNITS] }, { type: 'null' }] },
              inPantry: { type: 'boolean' },
            },
            required: ['name', 'quantity', 'unit', 'inPantry'],
          },
        },
        steps: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              text: { type: 'string' },
              minutes: { type: ['integer', 'null'] },
              ingredients: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    index: { type: 'integer', minimum: 0 },
                    quantity: { type: ['number', 'null'] },
                  },
                  required: ['index', 'quantity'],
                },
              },
            },
            required: ['title', 'text', 'minutes', 'ingredients'],
          },
        },
        tips: { type: 'array', items: { type: 'string' } },
        imagePrompt: { type: 'string' },
      },
      required: [
        'title',
        'description',
        'cuisine',
        'difficulty',
        'prepMinutes',
        'cookMinutes',
        'servings',
        'ingredients',
        'steps',
        'tips',
        'imagePrompt',
      ],
    },
  },
  required: ['type', 'question', 'recipe'],
} as const;
