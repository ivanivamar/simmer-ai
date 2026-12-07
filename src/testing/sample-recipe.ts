import type { Recipe } from '../app/core/recipes/recipe';

/** Receta de ejemplo para tests y para la pantalla de receta en desarrollo. */
export const SAMPLE_RECIPE: Recipe = {
  title: 'Pollo al curry con arroz basmati',
  description: 'Un curry suave y cremoso que se hace en una sartén.',
  cuisine: 'India',
  difficulty: 'easy',
  prepMinutes: 10,
  cookMinutes: 25,
  servings: 2,
  ingredients: [
    { name: 'Pechuga de pollo', quantity: 400, unit: 'g', inPantry: false },
    { name: 'Arroz basmati', quantity: 200, unit: 'g', inPantry: true },
    { name: 'Leche de coco', quantity: 200, unit: 'ml', inPantry: false },
    { name: 'Curry en polvo', quantity: 2, unit: 'cda', inPantry: true },
    { name: 'Cebolla', quantity: 1, unit: 'ud', inPantry: true },
    { name: 'Sal', quantity: null, unit: null, inPantry: true },
  ],
  steps: [
    {
      title: 'Prepara los ingredientes',
      text: 'Corta el pollo en dados y pica la cebolla.',
      minutes: null,
      ingredients: [
        { index: 0, quantity: 400 },
        { index: 4, quantity: 1 },
      ],
    },
    {
      title: 'Dora el pollo',
      text: 'Dora el pollo 6 minutos y añade el curry.',
      minutes: 6,
      ingredients: [
        { index: 0, quantity: 400 },
        { index: 3, quantity: 2 },
      ],
    },
    {
      title: 'Añade la leche de coco',
      text: 'Vierte la leche de coco y deja hervir suave 10 minutos.',
      minutes: 10,
      ingredients: [{ index: 2, quantity: 200 }],
    },
  ],
  tips: ['Si te gusta picante, añade una guindilla.'],
  imagePrompt: 'Chicken curry with basmati rice in a dark bowl',
};
