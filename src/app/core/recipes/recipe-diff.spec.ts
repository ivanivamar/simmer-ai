import { SAMPLE_RECIPE } from '../../features/dev/sample-recipe';
import type { Ingredient, Recipe, Step } from './recipe';
import { diffRecipes } from './recipe-diff';

const ing = (name: string, quantity: number | null, unit: Ingredient['unit']): Ingredient => ({
  name,
  quantity,
  unit,
  inPantry: false,
});

const step = (title: string, text: string, minutes: number | null = null): Step => ({
  title,
  text,
  minutes,
  ingredients: [],
});

const copy = (recipe: Recipe): Recipe => structuredClone(recipe);

/** Lo esencial de cada fila, para comparar sin repetir objetos enteros. */
const rows = (previous: Recipe, next: Recipe) =>
  diffRecipes(previous, next).ingredients.map((row) =>
    row.kind === 'changed'
      ? `${row.kind} ${row.ingredient.name} (antes ${row.before.quantity} ${row.before.unit})`
      : `${row.kind} ${row.ingredient.name}`,
  );

describe('diffRecipes', () => {
  it('sin cambios no marca nada', () => {
    const diff = diffRecipes(SAMPLE_RECIPE, copy(SAMPLE_RECIPE));
    expect(diff.hasChanges).toBe(false);
    expect(diff.ingredients.every((row) => row.kind === 'same')).toBe(true);
    expect(diff.changedSteps).toEqual([false, false, false]);
  });

  it('«más picante y sin leche de coco»: quitado, nuevo y cantidad distinta', () => {
    const next = copy(SAMPLE_RECIPE);
    next.ingredients = [
      ing('Pechuga de pollo', 400, 'g'),
      ing('Arroz basmati', 200, 'g'),
      ing('Tomate triturado', 200, 'g'),
      ing('Curry en polvo', 3, 'cda'),
      ing('Cebolla', 1, 'ud'),
      ing('Sal', null, null),
      ing('Guindilla fresca', 1, 'ud'),
    ];
    next.steps[2] = step(
      'Añade el tomate',
      'Vierte el tomate y la guindilla y deja hervir 10 minutos.',
      10,
    );

    expect(rows(SAMPLE_RECIPE, next)).toEqual([
      'same Pechuga de pollo',
      'same Arroz basmati',
      // El quitado queda donde estaba, antes del que lo sustituye.
      'removed Leche de coco',
      'new Tomate triturado',
      'changed Curry en polvo (antes 2 cda)',
      'same Cebolla',
      'same Sal',
      'new Guindilla fresca',
    ]);
    const diff = diffRecipes(SAMPLE_RECIPE, next);
    expect(diff.changedSteps).toEqual([false, false, true]);
    expect(diff.hasChanges).toBe(true);
  });

  it('reconoce el mismo ingrediente aunque cambie de forma o de sitio', () => {
    const previous = copy(SAMPLE_RECIPE);
    previous.ingredients = [ing('Tomates', 2, 'ud'), ing('Limón', 1, 'ud'), ing('Ajo', 1, 'ud')];
    const next = copy(previous);
    next.ingredients = [ing('Ajo', 1, 'ud'), ing('tomate', 2, 'ud'), ing('Limones', 1, 'ud')];
    expect(rows(previous, next)).toEqual(['same Ajo', 'same tomate', 'same Limones']);
  });

  it('un ingrediente quitado al principio aparece el primero', () => {
    const next = copy(SAMPLE_RECIPE);
    next.ingredients = next.ingredients.slice(1);
    expect(rows(SAMPLE_RECIPE, next)[0]).toBe('removed Pechuga de pollo');
  });

  it('un ingrediente quitado al final aparece el último', () => {
    const next = copy(SAMPLE_RECIPE);
    next.ingredients = next.ingredients.slice(0, -1);
    expect(rows(SAMPLE_RECIPE, next).at(-1)).toBe('removed Sal');
  });

  it('al cambiar las raciones compara por ración', () => {
    const next = copy(SAMPLE_RECIPE);
    next.servings = 4;
    next.ingredients = next.ingredients.map((i) => ({
      ...i,
      quantity: i.quantity === null ? null : i.quantity * 2,
    }));
    next.ingredients[3].quantity = 6; // curry: de 2 a 3 cucharadas por cada 2 raciones
    expect(rows(SAMPLE_RECIPE, next).filter((r) => !r.startsWith('same'))).toEqual([
      // «Antes» viene en las raciones nuevas, como lo que se ve en pantalla.
      'changed Curry en polvo (antes 4 cda)',
    ]);
  });

  it('500 g y 0,5 kg son la misma cantidad', () => {
    const previous = copy(SAMPLE_RECIPE);
    previous.ingredients = [ing('Harina', 500, 'g'), ing('Leche', 1, 'l')];
    const next = copy(previous);
    next.ingredients = [ing('Harina', 0.5, 'kg'), ing('Leche', 1000, 'ml')];
    expect(rows(previous, next)).toEqual(['same Harina', 'same Leche']);
  });

  it('pasar de «al gusto» a una cantidad es un cambio', () => {
    const next = copy(SAMPLE_RECIPE);
    next.ingredients[5] = ing('Sal', 1, 'cdta');
    expect(rows(SAMPLE_RECIPE, next)[5]).toBe('changed Sal (antes null null)');
  });

  it('con el mismo ingrediente dos veces, empareja cada uno con uno', () => {
    const previous = copy(SAMPLE_RECIPE);
    previous.ingredients = [ing('Aceite', 2, 'cda'), ing('Ajo', 1, 'ud'), ing('Aceite', 1, 'cda')];
    const next = copy(previous);
    next.ingredients = [ing('Aceite', 2, 'cda'), ing('Ajo', 1, 'ud')];
    expect(rows(previous, next)).toEqual(['same Aceite', 'same Ajo', 'removed Aceite']);
  });

  it('un paso nuevo al principio no marca los que solo se han movido', () => {
    const next = copy(SAMPLE_RECIPE);
    next.steps = [
      step('Lava el arroz', 'Lava el arroz hasta que el agua salga clara.'),
      ...next.steps,
    ];
    expect(diffRecipes(SAMPLE_RECIPE, next).changedSteps).toEqual([true, false, false, false]);
  });

  it('un paso reescrito o con otro tiempo se marca', () => {
    const next = copy(SAMPLE_RECIPE);
    next.steps[0] = { ...next.steps[0], text: 'Corta el pollo en tiras finas.' };
    next.steps[1] = { ...next.steps[1], minutes: 8 };
    expect(diffRecipes(SAMPLE_RECIPE, next).changedSteps).toEqual([true, true, false]);
  });

  it('ignora mayúsculas, tildes y espacios al comparar los pasos', () => {
    const next = copy(SAMPLE_RECIPE);
    next.steps[0] = { ...next.steps[0], text: ' corta el pollo en dados y pica la cebolla.' };
    expect(diffRecipes(SAMPLE_RECIPE, next).changedSteps[0]).toBe(false);
  });

  it('quitar un paso cuenta como cambio', () => {
    const next = copy(SAMPLE_RECIPE);
    next.steps = next.steps.slice(0, 2);
    const diff = diffRecipes(SAMPLE_RECIPE, next);
    expect(diff.removedSteps).toBe(1);
    expect(diff.changedSteps).toEqual([false, false]);
    expect(diff.hasChanges).toBe(true);
  });
});
