import {
  cleanName,
  type PantryItem,
  hasIngredient,
  pantryKeys,
  pantrySuggestions,
  planShoppingAdd,
  type ShoppingItem,
} from './pantry';

const shopping = (patch: Partial<ShoppingItem>): ShoppingItem => ({
  id: 's1',
  name: 'Tomate',
  nameKey: 'tomate',
  quantity: 2,
  unit: 'ud',
  checked: false,
  sourceRecipeIds: ['r1'],
  createdAt: null,
  ...patch,
});

const pantry = (name: string, nameKey: string): PantryItem => ({
  id: nameKey,
  name,
  nameKey,
  category: null,
  createdAt: null,
});

describe('planShoppingAdd', () => {
  it('crea un artículo nuevo con la receta de la que viene', () => {
    expect(
      planShoppingAdd([], { name: 'leche de coco', quantity: 200, unit: 'ml', recipeId: 'r1' }),
    ).toEqual({
      kind: 'create',
      item: {
        name: 'Leche de coco',
        nameKey: 'leche de coco',
        quantity: 200,
        unit: 'ml',
        checked: false,
        sourceRecipeIds: ['r1'],
      },
    });
  });

  it('fusiona el mismo ingrediente con la misma unidad sumando cantidades', () => {
    const write = planShoppingAdd([shopping({})], {
      name: 'Tomates',
      quantity: 3,
      unit: 'ud',
      recipeId: 'r2',
    });
    expect(write).toEqual({
      kind: 'update',
      id: 's1',
      patch: { quantity: 5, sourceRecipeIds: ['r1', 'r2'] },
    });
  });

  it('no repite la receta si ya estaba apuntada', () => {
    const write = planShoppingAdd([shopping({})], {
      name: 'Tomate',
      quantity: 1,
      unit: 'ud',
      recipeId: 'r1',
    });
    expect(write).toMatchObject({ patch: { sourceRecipeIds: ['r1'] } });
  });

  it('con otra unidad no fusiona', () => {
    const write = planShoppingAdd([shopping({})], { name: 'Tomate', quantity: 400, unit: 'g' });
    expect(write.kind).toBe('create');
  });

  it('no fusiona con lo que ya está en el carro', () => {
    const write = planShoppingAdd([shopping({ checked: true })], {
      name: 'Tomate',
      quantity: 1,
      unit: 'ud',
    });
    expect(write.kind).toBe('create');
  });

  it('sin cantidades se queda sin cantidad; con una, la conserva', () => {
    const none = shopping({ quantity: null, unit: null });
    expect(planShoppingAdd([none], { name: 'tomate', quantity: null, unit: null })).toMatchObject({
      patch: { quantity: null },
    });
    expect(planShoppingAdd([none], { name: 'tomate', quantity: 2, unit: null })).toMatchObject({
      patch: { quantity: 2 },
    });
  });
});

describe('hasIngredient', () => {
  const have = new Set(['arroz', 'leche', 'aceite de oliva', 'tomate']);

  it('reconoce el mismo ingrediente y sus variedades', () => {
    expect(hasIngredient(have, 'tomate')).toBe(true);
    expect(hasIngredient(have, 'arroz basmati')).toBe(true);
    expect(hasIngredient(new Set(['arroz basmati']), 'arroz')).toBe(true);
  });

  it('no confunde ingredientes distintos que empiezan igual', () => {
    expect(hasIngredient(have, 'leche de coco')).toBe(false);
    expect(hasIngredient(have, 'aceite')).toBe(false);
    expect(hasIngredient(have, 'tomate triturado')).toBe(true);
    expect(hasIngredient(have, 'pollo')).toBe(false);
  });
});

describe('pantrySuggestions', () => {
  it('sugiere lo usado en recetas que no está en la despensa, sin repetir', () => {
    expect(
      pantrySuggestions(
        ['Tomates', 'cebolla', 'Tomate', 'Ajo', 'Arroz basmati'],
        [pantry('Ajo', 'ajo')],
      ),
    ).toEqual(['Arroz basmati', 'Cebolla', 'Tomates']);
  });
});

describe('pantryKeys y cleanName', () => {
  it('reúne las claves y limpia los nombres', () => {
    expect(pantryKeys([pantry('Ajo', 'ajo')]).has('ajo')).toBe(true);
    expect(cleanName('  aceite   de oliva ')).toBe('Aceite de oliva');
  });
});
