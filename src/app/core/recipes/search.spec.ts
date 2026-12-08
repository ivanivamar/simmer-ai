import { SAMPLE_RECIPE } from '../../features/dev/sample-recipe';
import { searchTextOf } from './normalize';
import { searchRecipes } from './search';
import type { StoredRecipe } from './stored-recipe';

function stored(id: string, title: string, cuisine: string, ingredients: string[]): StoredRecipe {
  const recipe = {
    ...SAMPLE_RECIPE,
    title,
    cuisine,
    ingredients: ingredients.map((name) => ({ name, quantity: 1, unit: null, inPantry: false })),
  };
  return {
    ...recipe,
    id,
    prompt: '',
    paramsUsed: {},
    searchText: searchTextOf(recipe),
    rating: 0,
    favorite: false,
    cookedAt: [],
    lastChange: null,
    createdAt: null,
    updatedAt: null,
  };
}

describe('searchRecipes', () => {
  const curry = stored('1', 'Pollo al curry', 'India', ['Pechuga de pollo', 'Arroz basmati']);
  const tortilla = stored('2', 'Tortilla de patatas', 'Española', ['Patata', 'Huevo', 'Cebolla']);
  const ramen = stored('3', 'Ramen de miso', 'Japonesa', ['Fideos', 'Huevo', 'Miso']);
  const all = [curry, tortilla, ramen];

  it('busca por título, cocina e ingrediente', () => {
    expect(searchRecipes(all, 'tortilla')).toEqual([tortilla]);
    expect(searchRecipes(all, 'japonesa')).toEqual([ramen]);
    expect(searchRecipes(all, 'basmati')).toEqual([curry]);
    expect(searchRecipes(all, 'huevo')).toEqual([tortilla, ramen]);
  });

  it('no distingue mayúsculas ni tildes y exige todas las palabras', () => {
    expect(searchRecipes(all, 'ESPANOLA')).toEqual([tortilla]);
    expect(searchRecipes(all, 'huevo miso')).toEqual([ramen]);
    expect(searchRecipes(all, 'huevo pollo')).toEqual([]);
  });

  it('sin texto devuelve todas', () => {
    expect(searchRecipes(all, '   ')).toEqual(all);
  });

  it('calcula el texto si la receta no lo tiene guardado', () => {
    expect(searchRecipes([{ ...curry, searchText: '' }], 'pechuga')).toHaveLength(1);
  });
});
